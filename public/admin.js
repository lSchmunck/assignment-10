async function submitForm(form, endpoint, statusElement, successMessage) {
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  statusElement.className = "form-status";
  statusElement.textContent = "Saving…";

  const data = Object.fromEntries(new FormData(form));
  if (Object.hasOwn(data, "price")) {
    data.price = Number(data.price);
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "The information could not be saved.");
    }
    form.reset();
    statusElement.classList.add("form-success");
    statusElement.textContent = successMessage;
  } catch (error) {
    statusElement.classList.add("form-error");
    statusElement.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
}

document.querySelector("#menu-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitForm(
    event.currentTarget,
    "/api/v1/menu",
    document.querySelector("#menu-form-status"),
    "Menu item added. It's now on the customer menu."
  );
});

document.querySelector("#event-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitForm(
    event.currentTarget,
    "/api/v1/events",
    document.querySelector("#event-form-status"),
    "Event added. It's now on the upcoming stops list."
  );
});
