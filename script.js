const pages = document.querySelectorAll(".page");
const stickyNav = document.getElementById("sticky-nav");
const navLinks = document.querySelectorAll("[data-page-link]");

function showPage(id) {
  const target = document.getElementById(id) ? id : "home";

  pages.forEach((page) => {
    page.classList.toggle("active", page.id === target);
  });

  stickyNav.classList.toggle("visible", target !== "home");

  navLinks.forEach((link) => {
    link.classList.toggle("current", link.dataset.pageLink === target);
  });

  window.scrollTo(0, 0);
}

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const id = link.dataset.pageLink;
    if (location.hash !== `#${id}`) {
      location.hash = id;
    } else {
      showPage(id);
    }
  });
});

window.addEventListener("hashchange", () => {
  showPage(location.hash.slice(1));
});

showPage(location.hash.slice(1) || "home");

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
