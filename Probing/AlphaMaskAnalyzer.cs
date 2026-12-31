using System;
using System.Runtime.InteropServices;

namespace QuickLook.Plugin.AlphaVideoViewer.Probing
{
    // One vote per distinct timestamp. A real matte must explain where the RGB
    // foreground is, not merely contain gray pixels. Compare both in local UVs.
    internal sealed class AlphaMaskAnalyzer
    {
        private const int Size = 48, Count = Size * Size;
        private readonly byte[] mask = new byte[Count * 4], color = new byte[Count * 4];
        private readonly int[] votes = new int[4];
        private readonly bool[] seen = new bool[4];
        private bool structured;
        public int Hits { get; private set; }
        public int EmptyFrames { get; private set; }
        public void BeginFrame()
        {
            structured = false;
            EmptyFrames++;
        }
        public bool Relaxed { get; set; }

        public bool Measure(IntPtr pixels, int width, int height, int layout, out string detail)
        {
            bool vertical = layout >= 2;
            int w = vertical ? width : width / 2, h = vertical ? height / 2 : height;
            int offset = 4 * (vertical ? h * width : w);
            int a = (layout & 1) == 0 ? 0 : offset;
            int b = offset - a;
            int fg = 0, rgb = 0, overlap = 0, background = 0, white = 0, chromatic = 0;
            int movement = 0, together = 0;
            long light = 0, delta = 0;
            for (int y = 0; y < Size; y++)
            for (int x = 0; x < Size; x++)
            {
                int i = layout * Count + y * Size + x;
                int pos = 4 * (((2*y+1)*h/(2*Size))*width + (2*x+1)*w/(2*Size));
                int m = Marshal.ReadByte(pixels, pos+a+1);
                int r = Marshal.ReadByte(pixels, pos+b+2);
                int g = Marshal.ReadByte(pixels, pos+b+1);
                int blue = Marshal.ReadByte(pixels, pos+b);
                int c = Math.Max(r, Math.Max(g, blue));
                if (m > 24) fg++;
                if (m < 12) background++;
                if (m > 218) white++;
                if (c > 24) rgb++;
                if (m > 24 && c > 24) overlap++;
                if (c - Math.Min(r, Math.Min(g, blue)) > 10 && m > 24) chromatic++;
                // A grayscale copy next to the same color image is a comparison, not a matte.
                light += m;
                delta += Math.Abs(m - ((77*r + 150*g + 29*blue) >> 8));
                if (seen[layout] && Math.Abs(mask[i]-m)>24)
                {
                    movement++;
                    if (Math.Abs(color[i]-c)>12) together++;
                }
                mask[i]=(byte)m;
                color[i]=(byte)c;
            }
            seen[layout] = true;
            double iou = (double)overlap / Math.Max(1, fg+rgb-overlap);
            if (!structured && fg >= 12 && background >= 12 && iou >= .15)
            {
                structured = true;
                EmptyFrames--;
            }
            bool aligned = fg >= 12 && rgb >= 12 && background >= Count/25 &&
                chromatic >= 5 && iou >= .54 && delta > light * .055 &&
                (white >= 3 || iou >= .76) && (movement < 55 || together >= movement*.22);
            detail = $"layout={layout} fg={fg}/{rgb} overlap={iou:F2} white={white} motion={together}/{movement} difference={delta}/{light}";
            if (Relaxed && fg>=8 && rgb>=8 && background>=12 && iou>=.30 && delta>light*.04) aligned=true;
            if (aligned && ++votes[layout] > Hits) Hits = votes[layout];
            return aligned;
        }
    }
}
