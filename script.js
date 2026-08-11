function updateClock() {
  const now = new Date();
  const offsetMin = -now.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const offsetH = String(Math.floor(Math.abs(offsetMin) / 60)).padStart(2, "0");
  const time = now.toTimeString().slice(0, 8);
  document.getElementById("clock").textContent = `${time} (UTC ${sign}${offsetH}:00)`;
}
updateClock();
setInterval(updateClock, 1000);
