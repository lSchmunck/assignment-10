const eventStatus = document.querySelector("#event-status");
const eventDetail = document.querySelector("#event-detail");
const eventId = window.location.pathname.split("/").filter(Boolean).at(-1);

function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(date));
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(
    new Date(Date.UTC(2025, 0, 1, hours, minutes))
  );
}

async function loadEvent() {
  try {
    const response = await fetch(`/api/v1/events/${encodeURIComponent(eventId)}`);
    const event = await response.json();
    if (!response.ok) {
      throw new Error(event.error || "This event could not be found.");
    }

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "EVENT DETAILS";
    const title = document.createElement("h1");
    title.textContent = event.name;
    const description = document.createElement("p");
    description.className = "event-detail-intro";
    description.textContent = "Come visit our food truck at this event!";

    const details = document.createElement("div");
    details.className = "event-detail-facts";
    const dateFact = document.createElement("div");
    dateFact.className = "detail-fact";
    const dateLabel = document.createElement("span");
    dateLabel.textContent = "DATE";
    const dateValue = document.createElement("strong");
    dateValue.textContent = formatDate(event.date);
    dateFact.append(dateLabel, dateValue);

    const timeFact = document.createElement("div");
    timeFact.className = "detail-fact";
    const timeLabel = document.createElement("span");
    timeLabel.textContent = "TIME";
    const timeValue = document.createElement("strong");
    timeValue.textContent = formatTime(event.time);
    timeFact.append(timeLabel, timeValue);

    const locationFact = document.createElement("div");
    locationFact.className = "detail-fact";
    const locationLabel = document.createElement("span");
    locationLabel.textContent = "LOCATION";
    const locationValue = document.createElement("strong");
    locationValue.textContent = event.location;
    locationFact.append(locationLabel, locationValue);

    details.append(dateFact, timeFact, locationFact);
    eventDetail.append(eyebrow, title, description, details);
    eventDetail.hidden = false;
    eventStatus.hidden = true;
    document.title = `${event.name} | Schmunck's Sandwhich Shack`;
  } catch (error) {
    eventStatus.textContent = error.message;
    eventStatus.classList.add("status-error");
  }
}

loadEvent();
