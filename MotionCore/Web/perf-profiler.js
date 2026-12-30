// Shared performance panel engine for QuickLook WebView2 player plugins.
// Data model mirrors PagViewer v1.3.4 (official PAGViewer profiler):
//   - per-sample stage timings in microseconds
//   - whole-clip timeline aggregated into columns (size = max(60, (width + 1) / 4))
//   - stacked series, bar height = (value / maxTotal) * height * 0.85 + 1
//   - a column turns #E00F42 when its stacked total exceeds the frame budget
//   - future columns are dimmed to 0.43, hovered column turns white
// SVGA and AlphaVideo map their own measurements (render draw, texture upload) onto
// the same engine instead of PAG's PAGPlayer stage getters.
(function (global) {
    'use strict';

    var WARN_COLOR = '#E00F42';
    var EMPTY_COLOR = '#808080';

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function PerfProfiler(options) {
        options = options || {};
        this.canvas = options.canvas || null;
        this.series = options.series || []; // bottom -> top: [{ key, color }]
        this.budget = typeof options.budget === 'function' ? options.budget : function () { return 16667; };
        this.totalFrames = options.totalFrames || 0; // >0: frame-index timeline; 0: position timeline
        this.samples = {}; // key -> { pos, frameIndex, values: { seriesKey: us } }
        this.sampleCount = 0;
        this.lastSample = null;
        this.currentFrame = -1;
        this.currentPos = -1;
        this.hoverCol = -1;
    }

    PerfProfiler.prototype.reset = function (totalFrames) {
        this.samples = {};
        this.sampleCount = 0;
        this.lastSample = null;
        this.currentFrame = -1;
        this.currentPos = -1;
        this.hoverCol = -1;
        if (typeof totalFrames === 'number' && totalFrames >= 0) this.totalFrames = totalFrames;
    };

    PerfProfiler.prototype._normalizeValues = function (values) {
        var out = {};
        for (var i = 0; i < this.series.length; i++) {
            var k = this.series[i].key;
            var v = Number(values && values[k]);
            out[k] = isFinite(v) && v > 0 ? v : 0;
        }
        return out;
    };

    PerfProfiler.prototype._store = function (key, pos, frameIndex, values) {
        var sample = {
            pos: clamp(pos, 0, 0.999999),
            frameIndex: typeof frameIndex === 'number' ? frameIndex : -1,
            values: this._normalizeValues(values)
        };
        if (!this.samples[key]) this.sampleCount++;
        this.samples[key] = sample;
        this.lastSample = sample;
        this.currentPos = sample.pos;
        if (sample.frameIndex >= 0) this.currentFrame = sample.frameIndex;
    };

    // Frame-indexed recording (matches PAG official updateData: duplicate frame is overwritten).
    PerfProfiler.prototype.recordFrame = function (frameIndex, values) {
        if (!(this.totalFrames > 0) || frameIndex < 0 || frameIndex >= this.totalFrames) return;
        this._store('f' + frameIndex, frameIndex / this.totalFrames, frameIndex, values);
    };

    // Position-indexed recording for sources without a known frame count (e.g. alpha video).
    PerfProfiler.prototype.recordAt = function (key, pos01, values) {
        this._store(String(key), pos01, -1, values);
    };

    PerfProfiler.prototype.hasSamples = function () { return this.sampleCount > 0; };

    PerfProfiler.prototype.getSize = function () {
        var cw = this.canvas ? (this.canvas.clientWidth || 250) : 250;
        return Math.max(60, Math.floor((cw + 1) / 4));
    };

    PerfProfiler.prototype.buildColumns = function (size) {
        var nSeries = this.series.length;
        var sums = new Array(size), counts = new Array(size);
        for (var c = 0; c < size; c++) {
            sums[c] = new Array(nSeries);
            for (var j = 0; j < nSeries; j++) sums[c][j] = 0;
            counts[c] = 0;
        }
        var frameMode = this.totalFrames > 0;
        var ratio = frameMode ? size / this.totalFrames : 0;

        function addToColumn(self, sums, counts, c, vals, size) {
            if (c < 0 || c >= size) return;
            for (var s = 0; s < self.series.length; s++) {
                var k = self.series[s].key;
                sums[c][s] += vals[k] || 0;
            }
            counts[c]++;
        }

        for (var key in this.samples) {
            if (!Object.prototype.hasOwnProperty.call(this.samples, key)) continue;
            var sample = this.samples[key];
            if (frameMode && sample.frameIndex >= 0) {
                var c0 = Math.floor(sample.frameIndex * ratio);
                var c1 = Math.max(c0 + 1, Math.floor((sample.frameIndex + 1) * ratio));
                c0 = clamp(c0, 0, size);
                c1 = clamp(c1, c0 + 1, size);
                for (var cc = c0; cc < c1; cc++) addToColumn(this, sums, counts, cc, sample.values, size);
            } else {
                var col = clamp(Math.floor(sample.pos * size), 0, size - 1);
                addToColumn(this, sums, counts, col, sample.values, size);
            }
        }

        var cols = new Array(size), totals = new Array(size), maxTotal = 0;
        for (var i = 0; i < size; i++) {
            totals[i] = 0;
            if (!counts[i]) continue;
            var item = {};
            for (var k2 = 0; k2 < nSeries; k2++) {
                item[this.series[k2].key] = sums[i][k2] / counts[i];
                totals[i] += item[this.series[k2].key];
            }
            cols[i] = item;
            if (totals[i] > maxTotal) maxTotal = totals[i];
        }
        return { cols: cols, counts: counts, totals: totals, maxTotal: maxTotal };
    };

    PerfProfiler.prototype._budgetForColumn = function (col, size) {
        return this.budget(col === 0, col, size);
    };

    PerfProfiler.prototype.getColumnInfo = function (col) {
        var size = this.getSize();
        if (col < 0 || col >= size) return null;
        var data = this.buildColumns(size);
        if (!data.counts[col]) return null;
        var item = data.cols[col];
        var total = data.totals[col];
        return {
            values: item,
            total: total,
            warn: total > this._budgetForColumn(col, size),
            isFirst: col === 0
        };
    };

    PerfProfiler.prototype.getColumnFromX = function (clientX, rect) {
        var size = this.getSize();
        var w = (rect && rect.width) || (this.canvas ? this.canvas.clientWidth : 0) || 1;
        return Math.floor((clientX - rect.left) / (w / size));
    };

    PerfProfiler.prototype.draw = function () {
        if (!this.canvas) return;
        var cw = this.canvas.clientWidth || 250;
        var ch = this.canvas.clientHeight || 48;
        var dpr = Math.min(2, global.devicePixelRatio || 1);
        var pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
        if (this.canvas.width !== pw) this.canvas.width = pw;
        if (this.canvas.height !== ph) this.canvas.height = ph;
        var ctx = this.canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        var w = cw, h = ch;

        var size = this.getSize();
        var data = this.buildColumns(size);
        if (!data.maxTotal) return;

        var currentCol = -1;
        if (this.totalFrames > 0 && this.currentFrame >= 0) {
            currentCol = Math.min(size - 1, Math.floor(this.currentFrame * (size / this.totalFrames)));
        } else if (this.currentPos >= 0) {
            currentCol = Math.min(size - 1, Math.floor(this.currentPos * size));
        }

        var barStep = w / size;
        var rectW = Math.max(1, Math.min(3, Math.floor(barStep - 0.01)));
        var space = Math.max(0, barStep - rectW);
        var getH = function (v) {
            if (v <= 0) return 1;
            return (v / data.maxTotal) * h * 0.85 + 1;
        };

        for (var c = 0; c < size; c++) {
            if (!data.counts[c]) continue;
            var item = data.cols[c];
            var total = data.totals[c];
            var warn = total > this._budgetForColumn(c, size);
            var alpha = (currentCol < 0 || c <= currentCol) ? 1 : 0.43;
            var x = c * barStep + space / 2;
            var posY = 0;
            for (var s = 0; s < this.series.length; s++) {
                var def = this.series[s];
                var val = item[def.key] || 0;
                var color = warn ? WARN_COLOR : (def.color || EMPTY_COLOR);
                if (this.hoverCol === c) color = '#ffffff';
                ctx.globalAlpha = alpha;
                var sh = getH(val);
                var y = h - posY - sh;
                if (y < 0) { sh += y; y = 0; }
                if (sh > 0) {
                    ctx.fillStyle = color;
                    ctx.fillRect(x, y, Math.max(1, rectW), sh);
                }
                posY += getH(val);
            }
            ctx.globalAlpha = 1;
        }
    };

    PerfProfiler.prototype.getStats = function () {
        var seriesStats = {};
        var i;
        for (i = 0; i < this.series.length; i++) {
            seriesStats[this.series[i].key] = { cur: 0, avg: 0, max: 0, sum: 0 };
        }
        var count = 0;
        for (var key in this.samples) {
            if (!Object.prototype.hasOwnProperty.call(this.samples, key)) continue;
            var vals = this.samples[key].values;
            count++;
            for (i = 0; i < this.series.length; i++) {
                var k = this.series[i].key;
                var v = vals[k] || 0;
                var st = seriesStats[k];
                st.sum += v;
                if (v > st.max) st.max = v;
            }
        }
        for (i = 0; i < this.series.length; i++) {
            var k2 = this.series[i].key;
            seriesStats[k2].avg = count ? seriesStats[k2].sum / count : 0;
            seriesStats[k2].cur = this.lastSample ? (this.lastSample.values[k2] || 0) : 0;
        }
        return { count: count, series: seriesStats };
    };

    global.PerfProfiler = PerfProfiler;
    global.PERF_WARN_COLOR = WARN_COLOR;
})(window);
