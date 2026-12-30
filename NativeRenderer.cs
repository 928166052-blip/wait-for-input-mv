// Offline fallback renderer, NOT a Remotion/Chromium export.
// Reads the exact same deterministic scene command stream as index.tsx.
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Globalization;

public static class NativeRenderer {
    static readonly Dictionary<string, Image> Images = new Dictionary<string, Image>();
    static readonly Dictionary<string, SolidBrush> Brushes = new Dictionary<string, SolidBrush>();
    static readonly Dictionary<string, Pen> Pens = new Dictionary<string, Pen>();
    static readonly Dictionary<string, Font> Fonts = new Dictionary<string, Font>();
    static object Get(Dictionary<string,object> o, string k, object fallback) {
        object v; return o.TryGetValue(k,out v) && v!=null ? v : fallback;
    }
    static float N(Dictionary<string,object> o,string k,float fallback=0) { return Convert.ToSingle(Get(o,k,fallback),CultureInfo.InvariantCulture); }
    static string S(Dictionary<string,object> o,string k,string fallback="") { return Convert.ToString(Get(o,k,fallback),CultureInfo.InvariantCulture); }
    static bool B(Dictionary<string,object> o,string k) { return Convert.ToBoolean(Get(o,k,false)); }
    static Color ColorOf(Dictionary<string,object> o) {
        string s=S(o,"c","#eee9db");
        int alpha=(int)Math.Round(Math.Max(0,Math.Min(1,N(o,"a",1)))*63)*4;
        if(alpha>=252)alpha=255;
        Color c=ColorTranslator.FromHtml(s);
        return Color.FromArgb(alpha,c.R,c.G,c.B);
    }
    static SolidBrush BrushOf(Dictionary<string,object> o) {
        Color c=ColorOf(o); string key=c.ToArgb().ToString();
        SolidBrush b; if(!Brushes.TryGetValue(key,out b)) Brushes[key]=b=new SolidBrush(c);
        return b;
    }
    static Pen PenOf(Dictionary<string,object> o) {
        Color c=ColorOf(o); float w=Math.Max(0.2f,N(o,"w",1));
        w=(float)Math.Round(w*2)/2; w=Math.Max(0.5f,w);
        string key=c.ToArgb()+":"+w;
        Pen p; if(!Pens.TryGetValue(key,out p)) { Pens[key]=p=new Pen(c,w); p.StartCap=LineCap.Round;p.EndCap=LineCap.Round;p.LineJoin=LineJoin.Round; }
        return p;
    }
    static Font FontOf(Dictionary<string,object> o) {
        float sz=Math.Max(4,N(o,"size",24)); sz=(float)Math.Round(sz*2)/2;
        string name=B(o,"mono")?"Consolas":"Arial";
        bool bold=B(o,"bold"); string key=name+":"+sz+":"+bold;
        Font f; if(!Fonts.TryGetValue(key,out f))Fonts[key]=f=new Font(name,sz,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);
        return f;
    }
    static void Paint(Graphics g,Dictionary<string,object> o,string publicDir) {
        float x=N(o,"x"),y=N(o,"y"),w=N(o,"w"),h=N(o,"h"),r=N(o,"r");
        switch(S(o,"k")) {
            case "r": if(w>0&&h>0)g.FillRectangle(BrushOf(o),x,y,w,h);break;
            case "l":g.DrawLine(PenOf(o),N(o,"x1"),N(o,"y1"),N(o,"x2"),N(o,"y2"));break;
            case "c":if(r>0)g.DrawEllipse(PenOf(o),x-r,y-r,2*r,2*r);break;
            case "d":if(r>0)g.FillEllipse(BrushOf(o),x-r,y-r,2*r,2*r);break;
            case "p":
                var pts=(System.Collections.IList)Get(o,"pts",new object[0]);
                if(pts.Count>1){
                    var pf=new PointF[pts.Count];
                    for(int j=0;j<pts.Count;j++){
                        var v=(System.Collections.IList)pts[j];
                        pf[j]=new PointF(Convert.ToSingle(v[0]),Convert.ToSingle(v[1]));
                    }
                    g.DrawLines(PenOf(o),pf);
                }
                break;
            case "t":
                string s=S(o,"s"); if(s.Length==0)break;
                Font f=FontOf(o);
                using(var fmt=(StringFormat)StringFormat.GenericTypographic.Clone()){
                    fmt.FormatFlags|=StringFormatFlags.NoWrap|StringFormatFlags.MeasureTrailingSpaces;
                    string align=S(o,"align","left");if(align=="center"||align=="middle")fmt.Alignment=StringAlignment.Center;else if(align=="right"||align=="end")fmt.Alignment=StringAlignment.Far;
                    g.DrawString(s,f,BrushOf(o),new PointF(x,y-f.Size*0.9f),fmt);
                }
                break;
            case "i":
                string file=S(o,"file");Image im;
                if(!Images.TryGetValue(file,out im)){
                    string full=Path.Combine(publicDir,Path.GetFileName(file));
                    // Decode once to a native RGB surface, avoiding repeated
                    // PNG decompression/color conversion during DrawImage.
                    using(var raw=Image.FromFile(full)){
                        var decoded=new Bitmap(raw.Width,raw.Height,PixelFormat.Format24bppRgb);
                        using(var dg=Graphics.FromImage(decoded))dg.DrawImageUnscaled(raw,0,0);
                        Images[file]=im=decoded;
                    }
                }
                g.DrawImage(im,new RectangleF(x,y,w,h));break;
        }
    }
    static bool ValidFrame(string path){
        if(!File.Exists(path))return false;
        try {
            using(var s=File.OpenRead(path)){
                if(s.Length<1000||s.ReadByte()!=255||s.ReadByte()!=216)return false;
                s.Seek(-2,SeekOrigin.End);
                if(s.ReadByte()!=255||s.ReadByte()!=217)return false;
            }
            using(var im=Image.FromFile(path))return im.Width==1920&&im.Height==1080&&im.RawFormat.Guid==ImageFormat.Jpeg.Guid;
        } catch {return false;}
    }
    public static int Main(string[] args) {
        if(args.Length!=5){Console.Error.WriteLine("Usage: NativeRenderer commands.ndjson public frames start end");return 2;}
        string input=args[0],pub=args[1],outDir=args[2];
        int start,end;
        if(!int.TryParse(args[3],out start)||!int.TryParse(args[4],out end)||start<0||end<start||end>=5766){Console.Error.WriteLine("Invalid frame range");return 2;}
        Directory.CreateDirectory(outDir);
        var js=new JavaScriptSerializer { MaxJsonLength=16000000, RecursionLimit=100 };
        var jpg=Array.Find(ImageCodecInfo.GetImageEncoders(),x=>x.MimeType=="image/jpeg");
        using(var bitmap=new Bitmap(1920,1080,PixelFormat.Format24bppRgb))
        using(var g=Graphics.FromImage(bitmap))
        using(var enc=new EncoderParameters(1))
        using(var reader=new StreamReader(input)){
            enc.Param[0]=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,92L);
            g.SmoothingMode=SmoothingMode.AntiAlias;
            g.InterpolationMode=InterpolationMode.Bilinear;
            g.PixelOffsetMode=PixelOffsetMode.HighQuality;
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
            string line; int frame=-1; var sw=System.Diagnostics.Stopwatch.StartNew();
            while((line=reader.ReadLine())!=null){
                ++frame;if(frame<start)continue;if(frame>end)break;
                string path=Path.Combine(outDir,string.Format("frame_{0:D6}.jpg",frame));
                var root=(Dictionary<string,object>)js.DeserializeObject(line);
                if(Convert.ToInt32(Get(root,"frame",-1))!=frame)throw new InvalidDataException("Frame sequence mismatch");
                if(ValidFrame(path))continue;
                var commands=(System.Collections.IList)Get(root,"commands",new object[0]);
                g.Clear(Color.Black);
                foreach(var item in commands)Paint(g,(Dictionary<string,object>)item,pub);
                string tmp=path+".part";
                if(File.Exists(tmp))File.Delete(tmp); // only a temporary file inside the dedicated cache
                bitmap.Save(tmp,jpg,enc);
                if(File.Exists(path))File.Delete(path);
                File.Move(tmp,path);
                if(frame%150==0)Console.WriteLine("frame {0} / {1} at {2:F1}s",frame,end,sw.Elapsed.TotalSeconds);
            }
            if(frame<end)throw new InvalidDataException("Command stream ended before requested frame");
        }
        foreach(var v in Images.Values)v.Dispose();
        foreach(var v in Brushes.Values)v.Dispose();
        foreach(var v in Pens.Values)v.Dispose();
        foreach(var v in Fonts.Values)v.Dispose();
        return 0;
    }
}
