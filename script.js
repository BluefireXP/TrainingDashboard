alert("SCRIPT GELADEN");
const csvUrl =
  "https://docs.google.com/spreadsheets/d/16lAZD9jWNTkQLoEnL6TkqRcVhBLoQeps2S-eT-sV8wo/export?format=csv&gid=0";
let progressChart, dipsChart;
const workoutEl = document.getElementById("workout");
const recoveryEl = document.getElementById("recoveryStatus");
const pullEl = document.getElementById("pullVolume");
const dipEl = document.getElementById("dipVolume");
const totalEl = document.getElementById("weeklyTotal");
const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  aspectRatio: 1.7,
  plugins: { legend: { labels: { color: "#fff" } } },
  scales: {
    x: { ticks: { color: "#fff" }, grid: { color: "rgba(255,255,255,0.08)" } },
    y: { ticks: { color: "#fff" }, grid: { color: "rgba(255,255,255,0.08)" } },
  },
};
const recoveryClasses = [
  [(v) => v <= 2, "Extremely Bad", "recovery-extreme"],
  [(v) => v <= 5, "Bad", "recovery-bad"],
  [(v) => v <= 7, "Ok", "recovery-ok"],
  [() => true, "Good", "recovery-good"],
];
function parseDate(dateStr) {
  const [day, month, year = "2026"] = dateStr.split(".");
  return new Date(year, month - 1, day);
}
function getWeek(date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}
function makeChart(ctx, label, data, color, bg) {
  return new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        {
          label,
          data: data.values,
          borderColor: color,
          backgroundColor: bg,
          pointBackgroundColor: color,
          pointBorderColor: color,
          pointRadius: 4,
          tension: 0.3,
          borderWidth: 2,
        },
      ],
    },
    options: chartOptions,
  });
}
function setRecovery(value) {
  recoveryEl.className = "";
  if (Number.isNaN(value)) return (recoveryEl.textContent = "Kein Status");
  const [_, label, cls] = recoveryClasses.find(([check]) => check(value));
  recoveryEl.classList.add(cls);
  recoveryEl.textContent = `${label}${value < 5 ? "!" : ""}`;
}
async function loadData() {
  alert("loadData gestartet");
  try {
    const rows = (await fetch(csvUrl).then((r) => r.text()))
      .trim()
      .split("\n")
      .map((r) => r.split(","));
    const latest = rows[rows.length - 1];
    const validRows = rows
      .slice(1)
      .filter(
        ([, , , , , k1, k2]) =>
          k1?.trim() && k2?.trim() && !isNaN(+k1) && !isNaN(+k2),
      );
    const labels = validRows.map(([d]) => d);
    const pullData = validRows.map((r) => +r[5]);
    const dipData = validRows.map((r) => +r[6]);
    const pullReps = validRows.map((r) => +r[3]);
    const dipReps = validRows.map((r) => +r[4]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRow = rows.slice(1).find((r) => {
      const d = parseDate(r[0]);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === today.getTime();
    });

    workoutEl.textContent = todayRow ? todayRow[1] || "Kein Workout" : "Rest";
    setRecovery(todayRow ? Number(todayRow[2]) : NaN);
    if (!todayRow) recoveryEl.classList.add("recovery-rest");

    if (progressChart) progressChart.destroy();
    if (dipsChart) dipsChart.destroy();
    progressChart = makeChart(
      document.getElementById("progressChart").getContext("2d"),
      "Pull Ups Weight",
      { labels, values: pullData },
      "rgba(0, 255, 255, 0.95)",
      "rgba(0, 255, 255, 0.2)",
    );
    dipsChart = makeChart(
      document.getElementById("dipsChart").getContext("2d"),
      "Dips Weight",
      { labels, values: dipData },
      "rgba(255, 145, 0, 0.95)",
      "rgba(255, 145, 0, 0.2)",
    );

    const weekGroups = {};
    validRows.forEach((r, i) => {
      const d = parseDate(r[0]);
      const key = `${d.getFullYear()}-${getWeek(d)}`;
      weekGroups[key] ??= { pull: 0, dip: 0 };
      weekGroups[key].pull += pullReps[i];
      weekGroups[key].dip += dipReps[i];
    });

    const { pull = 0, dip = 0 } =
      weekGroups[`${today.getFullYear()}-${getWeek(today)}`] || {};
    pullEl.textContent = `Weekly Pull Reps: ${pull}`;
    dipEl.textContent = `Weekly Dip Reps: ${dip}`;
    totalEl.textContent = `Weekly Total Reps: ${pull + dip}`;
  } catch (e) {
    console.log("Daten nicht verfügbar", e);
  }
}
loadData();
setInterval(loadData, 5000);
