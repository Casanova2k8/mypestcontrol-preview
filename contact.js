const WHATSAPP_NUMBER = "18763365466";
const MAX_SERVICES = 4;

const form = document.getElementById("request-form");
const formStatus = document.getElementById("form-status");
const serviceSelect = document.getElementById("service-type");
const chosenList = document.getElementById("chosen-services");
const chosenServices = [];

/** Fill the Service type dropdown with one option per line of servicetype.md. */
async function loadServiceTypes() {
  const response = await fetch("servicetype.md");
  const text = await response.text();
  for (const line of text.split("\n")) {
    if (line.trim()) {
      serviceSelect.add(new Option(line.trim()));
    }
  }
}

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
    `Service type(s): ${chosenServices.join(", ")}`,
  ].join("\n");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = buildMessage(new FormData(form));
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener");
  formStatus.textContent = "WhatsApp has opened with your request. Press send in WhatsApp to finish.";
});

loadServiceTypes();
showChosenServices();
