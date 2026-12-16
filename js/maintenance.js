(function () {
  "use strict";

  const FC = window.FC;

  if (!FC) {
    console.error("FacilityCare app.js must load first.");
    return;
  }

  const STORAGE_KEY = "facilitycare-maintenance-v1";

  const TYPES = ["Preventive", "Corrective"];

  const TRANSITIONS = {
    Scheduled: ["In Progress", "Cancelled"],
    "In Progress": ["Completed"],
    Completed: [],
    Cancelled: []
  };

  const $ = (id) => document.getElementById(id);

  const requests = loadRequests();
  let latestReference = null;

  function getAssets() {
    return Array.isArray(FC.ASSETS) ? FC.ASSETS : [];
  }

  function assetId(asset) {
    return String(asset.id ?? asset.assetId ?? "");
  }

  function assetName(asset) {
    return String(
      asset.name ?? asset.assetName ?? assetId(asset)
    );
  }

  function findAsset(id) {
    return getAssets().find(
      (asset) => assetId(asset) === String(id)
    );
  }

  function validRequest(request) {
    return (
      request &&
      typeof request === "object" &&
      typeof request.reference === "string" &&
      typeof request.assetId === "string" &&
      TYPES.includes(request.type) &&
      typeof request.start === "string" &&
      Number.isFinite(request.duration) &&
      request.duration > 0 &&
      typeof request.description === "string" &&
      Object.hasOwn(TRANSITIONS, request.status)
    );
  }

  function loadRequests() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) return [];

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) return [];

      return parsed.filter(validRequest);
    } catch (error) {
      console.error("Maintenance storage unavailable or corrupt.", error);
      return [];
    }
  }

  function saveRequests() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(requests)
      );

      return true;
    } catch (error) {
      console.error("Something went wrong.", error);
      return false;
    }
  }

  function showError(message) {
    const element = $("maintenance-error");

    if (element) {
      element.textContent = message;
    }
  }

  function clearError() {
    showError("");
  }

  function populateAssets() {
    const select = $("maintenance-asset");

    if (!select) return;

    select.replaceChildren();

    select.add(new Option("Select an asset", ""));

    getAssets().forEach((asset) => {
      select.add(
        new Option(
          `${assetName(asset)} (${assetId(asset)})`,
          assetId(asset)
        )
      );
    });
  }

  function localDateTime(date, time) {
    const value = new Date(`${date}T${time}`);

    return Number.isNaN(value.getTime())
      ? null
      : value;
  }

  function validate(formData) {
    const {
      assetId,
      type,
      date,
      time,
      duration,
      description
    } = formData;

    if (
      !assetId ||
      !type ||
      !date ||
      !time ||
      !duration ||
      !description
    ) {
      return "Please complete all required fields.";
    }

    if (!findAsset(assetId)) {
      return "Please select a valid asset.";
    }

    if (!TYPES.includes(type)) {
      return "Please select a valid maintenance type.";
    }

    const start = localDateTime(date, time);

    if (
      !start ||
      start.getFullYear() !== Number(date.slice(0, 4)) ||
      start.getMonth() + 1 !== Number(date.slice(5, 7)) ||
      start.getDate() !== Number(date.slice(8, 10)) ||
      start.getHours() !== Number(time.slice(0, 2)) ||
      start.getMinutes() !== Number(time.slice(3, 5))
    ) {
      return "Please enter a valid date and time.";
    }

    if (start.getTime() <= Date.now()) {
      return "Maintenance must be scheduled in the future.";
    }

    const hours = Number(duration);

    if (
      !Number.isFinite(hours) ||
      hours <= 0
    ) {
      return "Duration must be greater than zero.";
    }

    return null;
  }

  function generateReference() {
    const today = new Date();

    const date = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("");

    const prefix = `FC-${date}-`;

    const existing = requests
      .filter((request) =>
        request.reference.startsWith(prefix)
      )
      .map((request) =>
        Number(request.reference.slice(prefix.length))
      )
      .filter(Number.isFinite);

    let sequence = Math.max(0, ...existing) + 1;

    let reference;

    do {
      reference =
        prefix + String(sequence).padStart(4, "0");

      sequence++;
    } while (
      requests.some(
        (request) => request.reference === reference
      )
    );

    return reference;
  }

  function formatDate(value) {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Invalid date"
      : date.toLocaleString();
  }

  function makeElement(tag, text) {
    const element = document.createElement(tag);

    if (text !== undefined) {
      element.textContent = String(text);
    }

    return element;
  }

  function addDetail(parent, label, value) {
    const paragraph = makeElement("p");

    const strong = makeElement("strong", `${label}: `);

    paragraph.append(
      strong,
      document.createTextNode(String(value))
    );

    parent.append(paragraph);
  }

  function getStatusClass(status) {
    if (typeof FC.statusClass === "function") {
      return FC.statusClass(status);
    }

    return "";
  }

  function showConfirmation(request) {
    const container = $("maintenance-confirmation");

    if (!container) return;

    container.replaceChildren();

    container.append(
      makeElement("h3", "Maintenance Scheduled Successfully")
    );

    addDetail(container, "Reference", request.reference);

    const asset = findAsset(request.assetId);

    addDetail(
      container,
      "Asset",
      asset ? assetName(asset) : request.assetId
    );

    addDetail(container, "Type", request.type);

    addDetail(
      container,
      "Scheduled Start",
      formatDate(request.start)
    );

    const end = new Date(
      new Date(request.start).getTime() +
      request.duration * 60 * 60 * 1000
    );

    addDetail(
      container,
      "Scheduled End",
      formatDate(end.toISOString())
    );

    addDetail(
      container,
      "Duration",
      `${request.duration} hours`
    );

    const status = makeElement("span", request.status);

    status.className =
        "badge " + getStatusClass(request.status);

    container.append(status);
  }

  function scheduleMaintenance(event) {
    event.preventDefault();

    clearError();

    const formData = {
      assetId: $("maintenance-asset").value,
      type: $("maintenance-type").value,
      date: $("maintenance-date").value,
      time: $("maintenance-time").value,
      duration: $("maintenance-duration").value,
      description:
        $("maintenance-description").value.trim()
    };

    const error = validate(formData);

    if (error) {
      showError(error);
      return;
    }

    const start = localDateTime(
      formData.date,
      formData.time
    );

    const request = {
      reference: generateReference(),
      assetId: formData.assetId,
      type: formData.type,
      start: start.toISOString(),
      duration: Number(formData.duration),
      description: formData.description,
      status: "Scheduled",
      createdAt: new Date().toISOString()
    };

    requests.push(request);

    if (!saveRequests()) {
      requests.pop();

      showError(
        "Unable to save request. Check browser storage."
      );

      return;
    }

    latestReference = request.reference;

    $("maintenance-form").reset();

    showConfirmation(request);

    renderRequests();

    // If the existing app exposes navigation,
    // use it without replacing Sunny's router.
    window.location.hash = "#confirmation";
  }

  function changeStatus(reference, nextStatus) {
    const request = requests.find(
      (item) => item.reference === reference
    );

    if (!request) {
      return false;
    }

    const allowed = TRANSITIONS[request.status] || [];

    if (!allowed.includes(nextStatus)) {
      return false;
    }

    const previousStatus = request.status;

    request.status = nextStatus;

    if (!saveRequests()) {
      request.status = previousStatus;
      return false;
    }

    renderRequests();

    return true;
  }

  function renderRequests() {
    const container = $("maintenance-list");

    if (!container) return;

    container.replaceChildren();

    const search = (
      $("maintenance-search")?.value || ""
    ).toLowerCase().trim();

    const statusFilter =
      $("maintenance-status-filter")?.value || "";

    const filtered = requests.filter((request) => {
      const asset = findAsset(request.assetId);

      const assetText = asset
        ? `${assetName(asset)} ${assetId(asset)}`
        : request.assetId;

      const matchesSearch =
        request.reference.toLowerCase().includes(search) ||
        assetText.toLowerCase().includes(search);

      const matchesStatus =
        !statusFilter ||
        request.status === statusFilter;

      return matchesSearch && matchesStatus;
    });

    if (filtered.length === 0) {
      container.append(
        makeElement("p", "No requests found")
      );

      return;
    }

    filtered
      .slice()
      .sort(
        (a, b) =>
          new Date(a.start) - new Date(b.start)
      )
      .forEach((request) => {
        const card = makeElement("article");

        card.className = "maintenance-card";

        const asset = findAsset(request.assetId);

        card.append(
          makeElement("h3", request.reference)
        );

        addDetail(
          card,
          "Asset",
          asset ? assetName(asset) : request.assetId
        );

        addDetail(card, "Type", request.type);

        addDetail(
          card,
          "Scheduled",
          formatDate(request.start)
        );

        addDetail(
          card,
          "Duration",
          `${request.duration} hours`
        );

        const status = makeElement(
          "p",
          request.status
        );

        status.className = getStatusClass(
          request.status
        );

        card.append(status);

        const allowed =
          TRANSITIONS[request.status] || [];

        allowed.forEach((nextStatus) => {
          const button = makeElement(
            "button",
            nextStatus
          );

          button.type = "button";

          button.addEventListener("click", () => {
            const changed = changeStatus(
              request.reference,
              nextStatus
            );

            if (!changed) {
              window.alert(
                "Status change failed or is not allowed."
              );
            }
          });

          card.append(button);
        });

        container.append(card);
      });
  }

  function initialize() {
    populateAssets();

    const form = $("maintenance-form");

    if (form) {
      form.addEventListener(
        "submit",
        scheduleMaintenance
      );
    }

    $("maintenance-search")?.addEventListener(
      "input",
      renderRequests
    );

    $("maintenance-status-filter")?.addEventListener(
      "change",
      renderRequests
    );

    renderRequests();

    if (latestReference) {
      const request = requests.find(
        (item) =>
          item.reference === latestReference
      );

      if (request) {
        showConfirmation(request);
      }
    }
    FC.onShow("schedule", function () {
     populateAssets();
    });

    FC.onShow("my-maintenance", function () {
        renderRequests();
    });

    FC.onShow("confirmation", function () {
        const request = requests.find(
            item => item.reference === latestReference
        );

        if (request) {
            showConfirmation(request);
        }
    });
    FC.guard("confirmation", function () {
        return Boolean(
            latestReference &&
            requests.some(
                item => item.reference === latestReference
            )
        );
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize
    );
  } else {
    initialize();
  }

  // Public API for integration and browser testing.
  window.FCMaintenance = {
    getRequests: () =>
      requests.map((request) => ({ ...request })),

    changeStatus,

    validate
  };
})();