using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Web.Script.Serialization;
using System.Collections.Generic;

namespace QuickLook.Plugin.AlphaVideoViewer.Probing
{
    public static partial class Mp4Probe
    {
        // YYEVA-Web parser: the data atom carries Base64(zlib(JSON)).
        // Search only the already bounded moov payload, never mdat.
        private static VapMetadata ParseYy(byte[] moov, int width, int height)
        {
            const string start = "yyeffectmp4json[[", end = "]]yyeffectmp4json";
            try
            {
                int pos = 0;
                while ((pos = Array.IndexOf(moov, (byte)'y', pos)) >= 0)
                {
                    int at = pos++;
                    if (at + start.Length >= moov.Length) break;
                    int k = 1;
                    while (k < start.Length && moov[at+k] == start[k]) k++;
                    if (k != start.Length) continue;
                    int offset = at + k;
                    int finish = Array.IndexOf(moov, (byte)']', offset);
                    if (finish <= offset || finish-offset > 1048576 || finish+end.Length > moov.Length ||
                        Encoding.ASCII.GetString(moov,finish,end.Length) != end) return null;
                    var bytes = Convert.FromBase64String(Encoding.ASCII.GetString(moov,offset,finish-offset));
                    if (bytes.Length < 8 || bytes[0]!=120 || (bytes[0]*256+bytes[1])%31!=0 || (bytes[1]&32)!=0) return null;
                    using (var stream = new MemoryStream(bytes,2,bytes.Length-6))
                    using (var reader = new DeflateStream(stream, CompressionMode.Decompress))
                    using (var output = new MemoryStream())
                    {
                        byte[] chunk = new byte[8192];
                        int n;
                        uint a=1,b=0;
                        while ((n=reader.Read(chunk,0,chunk.Length)) > 0)
                        {
                            if (output.Length+n > 2097152) return null;
                            for(int j=0;j<n;j++){ a=(a+chunk[j])%65521; b=(b+a)%65521; }
                            output.Write(chunk,0,n);
                        }
                        int tail=bytes.Length-4;
                        if (((b<<16)|a)!=(uint)(bytes[tail]<<24|bytes[tail+1]<<16|bytes[tail+2]<<8|bytes[tail+3])) return null;
                        var root = new JavaScriptSerializer { RecursionLimit=32 }
                            .Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(output.ToArray()));
                        var info = (Dictionary<string,object>)root["descript"];
                        if (ReadDouble(info,"width")!=width || ReadDouble(info,"height")!=height) return null;
                        var rgb = ReadRect(info["rgbFrame"],width,height);
                        var mask = ReadRect(info["alphaFrame"],width,height);
                        if (!Disjoint(rgb,mask)) return null;
                        return new VapMetadata { VideoW=width,VideoH=height,OutW=rgb[2]*width,OutH=rgb[3]*height,
                            RgbRect=rgb,AlphaRect=mask,IsYy=true };
                    }
                }
            }
            catch (Exception) { return null; }
            return null;
        }

        private static bool Disjoint(double[] r,double[] a)
        {
            if(r==null || a==null) return false;
            const double eps=1e-7;
            return r[0]+r[2]<=a[0]+eps || a[0]+a[2]<=r[0]+eps ||
                   r[1]+r[3]<=a[1]+eps || a[1]+a[3]<=r[1]+eps;
        }
    }
}
