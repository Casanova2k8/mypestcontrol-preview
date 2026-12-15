const WHATSAPP_NUMBER = "18763365466";
const EMAIL_ADDRESS = "mypestcontrol2000@yahoo.com";
const CC_ADDRESS = "mypestcontrol2000@gmail.com";
const MAX_SERVICES = 4;

const form = document.getElementById("request-form");
const formStatus = document.getElementById("form-status");
const emailButton = document.getElementById("email-button");
const serviceSelect = document.getElementById("service-type");
const chosenList = document.getElementById("chosen-services");
const chosenServices = [];
const propertySelect = document.getElementById("property-type");
const bedroomsField = document.getElementById("bedrooms-field");
const bedroomsSelect = document.getElementById("bedrooms");

/** Show the bedrooms question only for residential properties. */
propertySelect.addEventListener("change", () => {
  const isResidential = propertySelect.value === "Residential";
  bedroomsField.hidden = !isResidential;
  bedroomsSelect.disabled = !isResidential;
});

/** Redraw the chosen services and update the dropdown to match. */
function showChosenServices() {
  chosenList.replaceChildren();
  for (const service of chosenServices) {
    const item = document.createElement("li");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${service}`);
    remove.addEventListener("click", () => removeService(service));
    item.append(service, remove);
    chosenList.append(item);
  }
  for (const option of serviceSelect.options) {
    option.disabled = option.value === "" || chosenServices.includes(option.value);
  }
  serviceSelect.disabled = chosenServices.length >= MAX_SERVICES;
  serviceSelect.setCustomValidity(chosenServices.length ? "" : "Please choose at least one service.");
}

function removeService(service) {
  chosenServices.splice(chosenServices.indexOf(service), 1);
  showChosenServices();
  serviceSelect.focus();
}

serviceSelect.addEventListener("change", () => {
  chosenServices.push(serviceSelect.value);
  serviceSelect.value = "";
  showChosenServices();
});

/** Turn the filled-in form into the text of a WhatsApp message. */
function buildMessage(fields) {
  return [
    "Hello, I would like to request a visit.",
    "",
    `Name: ${fields.get("first-name")} ${fields.get("last-name")}`,
    `Phone: ${fields.get("phone")}`,
    `Address: ${fields.get("street")}, ${fields.get("city")}, ${fields.get("parish")}`,
    `Property type: ${fields.get("property-type")}`,
    fields.has("bedrooms") && `Bedrooms: ${fields.get("bedrooms")}`,
    `Service type(s): ${chosenServices.join(", ")}`,
    optionalLine("Details", fields.get("details")),
    optionalLine("Preferred day or time", fields.get("preferred-time")),
  ].filter((line) => line !== false).join("\n");
}

/** A "Label: value" line, or false when the optional field was left empty. */
function optionalLine(label, value) {
  return value.trim() !== "" && `${label}: ${value.trim()}`;
}

/** Tell the visitor what to do next, with a backup link in case WhatsApp did not open. */
function showSentStatus(url) {
  const backup = document.createElement("a");
  backup.href = url;
  backup.target = "_blank";
  backup.rel = "noopener";
  backup.textContent = "open WhatsApp here";
  formStatus.replaceChildren(
    "WhatsApp should now open with your request ready. Press send in WhatsApp to finish. If it did not open, ",
    backup,
    ".",
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = buildMessage(new FormData(form));
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener");
  showSentStatus(url);
});

/** Send the same request by email, for visitors without WhatsApp. */
emailButton.addEventListener("click", () => {
  if (!form.reportValidity()) {
    return;
  }
  const body = buildMessage(new FormData(form));
  location.href = `mailto:${EMAIL_ADDRESS}?cc=${CC_ADDRESS}&subject=${encodeURIComponent("Request a visit")}&body=${encodeURIComponent(body)}`;
  formStatus.textContent = "Your email app should now open with your request ready. Press send in your email app to finish.";
});

showChosenServices();
