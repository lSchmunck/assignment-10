const menuGrid = document.querySelector("#menu-grid");
const menuStatus = document.querySelector("#menu-status");
const eventsList = document.querySelector("#events-list");
const eventsStatus = document.querySelector("#events-status");

function formatPrice(price) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(new Date(date));
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(
    new Date(Date.UTC(2025, 0, 1, hours, minutes))
  );
}

function createMenuCard(item, index) {
  const card = document.createElement("article");
  card.className = "menu-card";

  const image = document.createElement("img");
  image.className = "menu-card-image";
  image.src = item.image;
  image.alt = item.name;
  image.loading = "lazy";

  const content = document.createElement("div");
  content.className = "menu-card-content";
  const number = document.createElement("span");
  number.className = "menu-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const name = document.createElement("h3");
  name.textContent = item.name;
  const description = document.createElement("p");
  description.textContent = item.description;
  const price = document.createElement("span");
  price.className = "menu-price";
  price.textContent = formatPrice(item.price);

  content.append(number, name, description, price);
  card.append(image, content);
  return card;
}

function createEventRow(event) {
  const link = document.createElement("a");
  link.className = "event-row";
  link.href = `/event/${encodeURIComponent(event._id)}`;

  const date = document.createElement("span");
  date.className = "event-date";
  const dateParts = formatDate(event.date).split(" ");
  const month = document.createElement("span");
  month.textContent = dateParts[1].replace(",", "");
  const day = document.createElement("strong");
  day.textContent = dateParts[2];
  date.append(month, day);

  const info = document.createElement("span");
  info.className = "event-info";
  const name = document.createElement("strong");
  name.textContent = event.name;
  const location = document.createElement("span");
  location.textContent = event.location;
  info.append(name, location);

  const time = document.createElement("span");
  time.className = "event-time";
  time.textContent = formatTime(event.time);
  const arrow = document.createElement("span");
  arrow.className = "event-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  link.append(date, info, time, arrow);
  return link;
}

async function loadCollection(url, list, status, createElement, emptyMessage) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("The information could not be loaded.");
    }
    const records = await response.json();
    status.hidden = true;
    if (records.length === 0) {
      status.textContent = emptyMessage;
      status.hidden = false;
      return;
    }
    records.forEach((record, index) => list.append(createElement(record, index)));
  } catch (error) {
    status.textContent = error.message;
    status.classList.add("status-error");
    status.hidden = false;
  }
}

loadCollection("/api/v1/menu", menuGrid, menuStatus, createMenuCard, "The menu is taking a little break. Check back soon.");
loadCollection("/api/v1/events", eventsList, eventsStatus, createEventRow, "No upcoming stops just yet. Check back soon.");
