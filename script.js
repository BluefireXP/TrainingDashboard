var csvUrl =
  "https://docs.google.com/spreadsheets/d/16lAZD9jWNTkQLoEnL6TkqRcVhBLoQeps2S-eT-sV8wo/export?format=csv&gid=0";

var progressChart = null;
var dipsChart = null;

function parseDate(dateStr) {
  var parts = dateStr.split(".");
  var day = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10) - 1;
  var year = 2026;

  return new Date(year, month, day);
}

function getWeekNumber(date) {
  var firstDay = new Date(date.getFullYear(), 0, 1);
  var pastDays = (date - firstDay) / 86400000;

  return Math.ceil((pastDays + firstDay.getDay() + 1) / 7);
}

function setRecovery(value) {
  var el = document.getElementById("recoveryStatus");

  el.className = "";

  if (isNaN(value)) {
    el.innerHTML = "Kein Status";
    return;
  }

  if (value <= 2) {
    el.innerHTML = "Extremely Bad";
    el.className = "recovery-extreme";
  } else if (value <= 5) {
    el.innerHTML = "Bad";
    el.className = "recovery-bad";
  } else if (value <= 7) {
    el.innerHTML = "Ok";
    el.className = "recovery-ok";
  } else {
    el.innerHTML = "Good";
    el.className = "recovery-good";
  }
}

function loadData() {

  var xhr = new XMLHttpRequest();

  xhr.onreadystatechange = function () {

    if (xhr.readyState === 4 && xhr.status === 200) {

      var text = xhr.responseText;

      var rows = text.replace(/\r/g, "").split("\n");

      var labels = [];
      var pullWeights = [];
      var dipWeights = [];

      var weeklyPull = 0;
      var weeklyDip = 0;

      var today = new Date();
      today.setHours(0, 0, 0, 0);

      var currentWeek = getWeekNumber(today);

      var todayWorkout = "Rest";
      var todayRecovery = NaN;

      var i;

      for (i = 1; i < rows.length; i++) {

        var cols = rows[i].split(",");

        if (cols.length < 7) {
          continue;
        }

        var dateStr = cols[0];
        var workout = cols[1];
        var recovery = Number(cols[2]);

        var pullReps = Number(cols[3]);
        var dipReps = Number(cols[4]);

        var pullWeight = Number(cols[5]);
        var dipWeight = Number(cols[6]);

        if (pullWeight > 0 && dipWeight > 0) {
          labels.push(dateStr);
          pullWeights.push(pullWeight);
          dipWeights.push(dipWeight);
        }

        var d = parseDate(dateStr);
        d.setHours(0, 0, 0, 0);

        if (d.getTime() === today.getTime()) {
          todayWorkout = workout;
          todayRecovery = recovery;
        }

        if (getWeekNumber(d) === currentWeek) {
          weeklyPull += pullReps;
          weeklyDip += dipReps;
        }
      }

      document.getElementById("workout").innerHTML = todayWorkout;

      setRecovery(todayRecovery);

      document.getElementById("pullVolume").innerHTML =
        "Weekly Pull Reps: " + weeklyPull;

      document.getElementById("dipVolume").innerHTML =
        "Weekly Dip Reps: " + weeklyDip;

      document.getElementById("weeklyTotal").innerHTML =
        "Weekly Total Reps: " + (weeklyPull + weeklyDip);

      if (progressChart !== null) {
        progressChart.destroy();
      }

      if (dipsChart !== null) {
        dipsChart.destroy();
      }

      progressChart = new Chart(
        document.getElementById("progressChart"),
        {
          type: "line",
          data: {
            labels: labels,
            datasets: [{
              label: "Pull Ups Weight",
              data: pullWeights,
              borderColor: "cyan",
              backgroundColor: "rgba(0,255,255,0.2)",
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false
          }
        }
      );

      dipsChart = new Chart(
        document.getElementById("dipsChart"),
        {
          type: "line",
          data: {
            labels: labels,
            datasets: [{
              label: "Dips Weight",
              data: dipWeights,
              borderColor: "orange",
              backgroundColor: "rgba(255,165,0,0.2)",
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false
          }
        }
      );

    }
  };

  xhr.open(
    "GET",
    csvUrl + "&t=" + new Date().getTime(),
    true
  );

  xhr.send();
}

loadData();

setInterval(loadData, 30000);