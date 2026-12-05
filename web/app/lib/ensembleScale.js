// Y-axis and value helpers for the ensemble rain charts.
// Precipitation cannot go below zero; small totals need a tighter tick interval
// in both millimetres and inches (Highcharts' default often jumps to 0, 5, 15).

export function clampRain(mm) {
    if (mm == null || mm === "") return null;
    const x = Number(mm);
    if (!Number.isFinite(x)) return null;
    return x < 0 ? 0 : x;
}

export function displayRain(mm, unit) {
    const x = clampRain(mm);
    if (x == null) return null;
    return unit === "us" ? x / 25.4 : x;
}

// Period amounts from a cumulative series (first value is the first period).
// Tiny negative diffs from rounding are clamped to 0.
export function periodFromCumulative(values) {
    const out = [];
    let prev = 0;
    let seen = false;
    for (let i = 0; i < (values || []).length; i++) {
        const v = values[i];
        if (v == null) {
            out.push(null);
            continue;
        }
        const cur = Number(v);
        if (!Number.isFinite(cur)) {
            out.push(null);
            continue;
        }
        const inc = seen ? cur - prev : cur;
        const clamped = inc < 0 ? 0 : inc;
        out.push(Math.round(clamped * 1000) / 1000);
        prev = cur;
        seen = true;
    }
    return out;
}

function tickTable(unit) {
    // [span at or below this, tick interval], in display units.
    if (unit === "us") {
        return [
            [0.05, 0.01],
            [0.1, 0.02],
            [0.25, 0.05],
            [0.5, 0.1],
            [1, 0.2],
            [2, 0.5],
            [5, 1],
            [Infinity, 2],
        ];
    }
    return [
        [1, 0.2],
        [2, 0.5],
        [5, 1],
        [10, 2],
        [20, 5],
        [50, 10],
        [100, 20],
        [Infinity, 50],
    ];
}

export function rainTickInterval(span, unit) {
    const s = Math.max(0, Number(span) || 0);
    const table = tickTable(unit);
    for (let i = 0; i < table.length; i++) {
        if (s <= table[i][0]) return table[i][1];
    }
    return table[table.length - 1][1];
}

// Soft floor so a dry or almost-dry series still has a readable axis (1 mm, or
// the same in inches). The axis may grow with the data; it is not a hard max.
export function rainSoftMax(unit) {
    return unit === "us" ? 1 / 25.4 : 1;
}

export function rainYAxis(unit, values) {
    const nums = (values || []).map((v) => Number(v)).filter((v) => Number.isFinite(v) && v >= 0);
    const dataMax = nums.length ? Math.max(0, ...nums) : 0;
    const softMax = rainSoftMax(unit);
    const span = Math.max(dataMax, softMax);
    const tickInterval = rainTickInterval(span, unit);
    const max = Math.max(softMax, Math.ceil((dataMax - 1e-12) / tickInterval) * tickInterval);
    const decimals = unit === "us" ? 2 : (tickInterval < 1 ? 1 : 0);
    return {
        min: 0,
        max,
        softMax,
        tickInterval,
        startOnTick: true,
        endOnTick: true,
        minPadding: 0,
        maxPadding: 0,
        allowDecimals: tickInterval < 1,
        labels: {
            style: { fontSize: "0.72rem" },
            formatter() {
                const n = Number(this.value);
                if (!Number.isFinite(n)) return "";
                if (decimals === 0 || Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
                return n.toFixed(decimals);
            },
        },
    };
}

export function collectAxisValues(points) {
    const out = [];
    (points || []).forEach((pt) => {
        if (pt == null) return;
        if (Array.isArray(pt)) {
            for (let i = 1; i < pt.length; i++) {
                if (Number.isFinite(pt[i])) out.push(pt[i]);
            }
        } else if (typeof pt === "object") {
            if (Number.isFinite(pt.y)) out.push(pt.y);
            if (Number.isFinite(pt.low)) out.push(pt.low);
            if (Number.isFinite(pt.high)) out.push(pt.high);
        } else if (Number.isFinite(pt)) {
            out.push(pt);
        }
    });
    return out;
}
