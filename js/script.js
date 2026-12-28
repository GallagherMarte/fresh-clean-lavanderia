(() => {
  "use strict";

  const requestStorageKey = "freshCleanRequests";
  const form = document.getElementById("request-form");
  const formErrors = document.getElementById("form-errors");
  const errorList = document.getElementById("form-error-list");
  const successMessage = document.getElementById("form-success");
  const requestList = document.getElementById("request-list");
  const emptyRequests = document.getElementById("empty-requests");
  const clearRequestsButton = document.getElementById("clear-requests");
  const storageError = document.getElementById("storage-error");
  const reviewDialog = document.getElementById("review-dialog");
  const reviewSummary = document.getElementById("review-summary");
  const dialogStorageError = document.getElementById("dialog-storage-error");
  const confirmRequestButton = document.getElementById("confirm-request");
  const dateInput = document.getElementById("pickup-date");
  const quantityInput = document.getElementById("quantity");
  const quantityUnit = document.getElementById("quantity-unit");
  if (!form) return;

  document.getElementById("current-year").textContent = String(new Date().getFullYear());

  const localDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  dateInput.min = localDateString(new Date());
  quantityInput.step = quantityUnit.value === "prendas" ? "1" : "0.1";

  const errorFields = [
    { id: "customer-name", label: "Nombre completo", validate: (field) => field.value.trim() ? "" : "Escribe tu nombre completo." },
    {
      id: "customer-phone",
      label: "Teléfono",
      validate: (field) => {
        const digits = field.value.replace(/\D/g, "");
        if (!field.value.trim()) return "Escribe un número de teléfono.";
        if (!/^[\d+().\s-]+$/.test(field.value.trim()) || digits.length < 7 || digits.length > 15) {
          return "Usa entre 7 y 15 dígitos; puedes incluir espacios, +, guiones o paréntesis.";
        }
        return "";
      }
    },
    {
      id: "customer-email",
      label: "Correo electrónico",
      validate: (field) => {
        if (!field.value.trim()) return "Escribe tu correo electrónico.";
        return field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())
          ? "Escribe un correo con un formato válido (por ejemplo, nombre@correo.com)."
          : "";
      }
    },
    { id: "service-type", label: "Servicio", validate: (field) => field.value ? "" : "Selecciona un servicio." },
    {
      id: "quantity",
      label: "Cantidad",
      validate: (field) => {
        const amount = Number(field.value);
        if (!field.value.trim()) return "Indica una cantidad aproximada.";
        if (!Number.isFinite(amount) || amount <= 0) return "La cantidad debe ser un número mayor que cero.";
        if (form.elements.unit.value === "prendas" && !Number.isInteger(amount)) return "Para prendas, indica una cantidad entera.";
        return "";
      }
    },
    {
      id: "pickup-date",
      label: "Fecha preferida",
      validate: (field) => {
        if (!field.value) return "Selecciona una fecha preferida.";
        return field.value < localDateString(new Date()) ? "La fecha no puede estar en el pasado." : "";
      }
    },
    { id: "customer-address", label: "Dirección", validate: (field) => field.value.trim() ? "" : "Escribe una dirección para coordinar." }
  ];

  const modeInputs = [...form.querySelectorAll('input[name="mode"]')];

  function setFieldError(field, message) {
    const errorElement = document.getElementById(`${field.id}-error`);
    if (errorElement) errorElement.textContent = message;
    field.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function clearValidation() {
    errorFields.forEach(({ id }) => setFieldError(document.getElementById(id), ""));
    document.getElementById("mode-error").textContent = "";
    modeInputs.forEach((input) => input.removeAttribute("aria-invalid"));
    formErrors.hidden = true;
    errorList.replaceChildren();
  }

  function validateForm() {
    clearValidation();
    const errors = [];
    errorFields.forEach(({ id, label, validate }) => {
      const field = document.getElementById(id);
      const message = validate(field);
      if (message) {
        setFieldError(field, message);
        errors.push({ field, label, message });
      }
    });

    if (!modeInputs.some((input) => input.checked)) {
      document.getElementById("mode-error").textContent = "Selecciona una modalidad.";
      modeInputs.forEach((input) => input.setAttribute("aria-invalid", "true"));
      errors.push({ field: modeInputs[0], label: "Modalidad", message: "Selecciona una modalidad." });
    }

    if (errors.length) {
      errors.forEach(({ field, label, message }) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${field.id || "mode-error"}`;
        link.textContent = `${label}: ${message}`;
        link.addEventListener("click", (event) => {
          event.preventDefault();
          field.focus();
        });
        item.append(link);
        errorList.append(item);
      });
      formErrors.hidden = false;
      formErrors.focus();
      return null;
    }

    const data = new FormData(form);
    return {
      name: String(data.get("name")).trim(),
      phone: String(data.get("phone")).trim(),
      email: String(data.get("email")).trim(),
      service: String(data.get("service")),
      quantity: String(data.get("quantity")),
      unit: String(data.get("unit")),
      date: String(data.get("date")),
      address: String(data.get("address")).trim(),
      mode: String(data.get("mode")),
      comments: String(data.get("comments") || "").trim()
    };
  }

  function addSummaryRow(container, label, value) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value || "—";
    row.append(term, description);
    container.append(row);
  }

  function showReview(request) {
    reviewSummary.replaceChildren();
    const rows = [
      ["Nombre", request.name],
      ["Teléfono", request.phone],
      ["Correo", request.email],
      ["Servicio", request.service],
      ["Cantidad", `${request.quantity} ${request.unit}`],
      ["Fecha preferida", request.date],
      ["Dirección", request.address],
      ["Modalidad", request.mode],
      ["Comentarios", request.comments || "Sin comentarios"]
    ];
    rows.forEach(([label, value]) => addSummaryRow(reviewSummary, label, value));
    dialogStorageError.hidden = true;
    reviewDialog.showModal();
  }

  function readStoredRequests() {
    let stored;
    try {
      stored = localStorage.getItem(requestStorageKey);
    } catch (error) {
      throw new Error("No se pudo acceder al almacenamiento local de este navegador.", { cause: error });
    }
    if (stored === null) return [];
    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) throw new TypeError("El contenido guardado no es una lista.");
      return parsed;
    } catch (error) {
      throw new Error("Los datos guardados no se pudieron leer porque están dañados o tienen un formato inesperado.", { cause: error });
    }
  }

  function appendDetail(container, label, value) {
    const wrapper = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value || "—";
    wrapper.append(term, description);
    container.append(wrapper);
  }

  function renderStoredRequests(requests) {
    requestList.replaceChildren();
    requests.forEach((request, index) => {
      const details = document.createElement("details");
      details.className = "saved-request";
      const summary = document.createElement("summary");
      const title = document.createElement("strong");
      const service = document.createElement("span");
      const date = document.createElement("span");
      title.textContent = request.name;
      service.textContent = request.service;
      date.textContent = request.date;
      summary.append(title, service, date);
      const definitionList = document.createElement("dl");
      [
        ["Teléfono", request.phone],
        ["Correo", request.email],
        ["Cantidad", `${request.quantity} ${request.unit}`],
        ["Dirección", request.address],
        ["Modalidad", request.mode],
        ["Comentarios", request.comments || "Sin comentarios"]
      ].forEach(([label, value]) => appendDetail(definitionList, label, value));
      details.append(summary, definitionList);
      requestList.append(details);
    });
    const hasRequests = requests.length > 0;
    emptyRequests.hidden = hasRequests;
    clearRequestsButton.hidden = !hasRequests;
  }

  function refreshStoredRequests() {
    storageError.hidden = true;
    try {
      renderStoredRequests(readStoredRequests());
    } catch (error) {
      requestList.replaceChildren();
      emptyRequests.hidden = true;
      clearRequestsButton.hidden = true;
      storageError.textContent = error.message;
      storageError.hidden = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    successMessage.hidden = true;
    const request = validateForm();
    if (request) showReview(request);
  });

  form.addEventListener("input", (event) => {
    if (event.target.matches("input, select, textarea")) {
      const field = event.target;
      if (!formErrors.hidden) {
        formErrors.hidden = true;
        errorList.replaceChildren();
      }
      if (field.type === "radio") {
        document.getElementById("mode-error").textContent = "";
        modeInputs.forEach((input) => input.removeAttribute("aria-invalid"));
      } else {
        const entry = errorFields.find(({ id }) => id === field.id);
        if (entry) setFieldError(field, entry.validate(field));
      }
      if (formErrors.hidden === false && !form.querySelector('[aria-invalid="true"]')) formErrors.hidden = true;
    }
  });

  form.addEventListener("change", (event) => {
    if (event.target === dateInput && dateInput.value && dateInput.value < localDateString(new Date())) {
      setFieldError(dateInput, "La fecha no puede estar en el pasado.");
    }
  });

  quantityUnit.addEventListener("change", () => {
    quantityInput.step = quantityUnit.value === "prendas" ? "1" : "0.1";
    if (quantityInput.value || quantityInput.getAttribute("aria-invalid") === "true") {
      const quantityError = errorFields.find(({ id }) => id === "quantity").validate(quantityInput);
      setFieldError(quantityInput, quantityError);
    }
  });

  confirmRequestButton.addEventListener("click", () => {
    const request = validateForm();
    if (!request) {
      reviewDialog.close();
      formErrors.focus();
      return;
    }
    let requests;
    try {
      requests = readStoredRequests();
      requests.unshift({ ...request, createdAt: new Date().toISOString() });
      localStorage.setItem(requestStorageKey, JSON.stringify(requests));
      requests = readStoredRequests();
    } catch (error) {
      dialogStorageError.textContent = `${error.message} No se confirmó ni guardó la solicitud.`;
      dialogStorageError.hidden = false;
      return;
    }

    renderStoredRequests(requests);
    reviewDialog.close();
    form.reset();
    clearValidation();
    dateInput.min = localDateString(new Date());
    quantityInput.step = quantityUnit.value === "prendas" ? "1" : "0.1";
    successMessage.textContent = "Solicitud guardada en este navegador. No se envió a la empresa ni a un servidor central.";
    successMessage.hidden = false;
    successMessage.focus();
    document.getElementById("solicitudes-locales").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.querySelectorAll("[data-dialog-close]").forEach((button) => {
    button.addEventListener("click", () => reviewDialog.close());
  });

  clearRequestsButton.addEventListener("click", () => {
    if (!window.confirm("¿Borrar todas las solicitudes guardadas en este navegador? Esta acción no se puede deshacer.")) return;
    try {
      localStorage.removeItem(requestStorageKey);
      refreshStoredRequests();
      successMessage.textContent = "Se borraron las solicitudes guardadas en este navegador.";
      successMessage.hidden = false;
      successMessage.focus();
    } catch (error) {
      storageError.textContent = `No se pudieron borrar los datos locales: ${error.message}`;
      storageError.hidden = false;
    }
  });

  document.querySelectorAll("[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      const serviceSelect = document.getElementById("service-type");
      const wantedService = link.dataset.service;
      if ([...serviceSelect.options].some((option) => option.value === wantedService)) {
        serviceSelect.value = wantedService;
      }
    });
  });

  const navMenu = document.getElementById("main-navigation");
  navMenu.querySelectorAll("a[href^='#']").forEach((link) => {
    link.addEventListener("click", () => {
      if (navMenu.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
      }
    });
  });

  const galleryItems = [...document.querySelectorAll("[data-gallery-index]")];
  const galleryDialog = document.getElementById("gallery-dialog");
  const galleryImage = document.getElementById("gallery-dialog-image");
  const galleryCaption = document.getElementById("gallery-dialog-caption");
  const galleryCount = document.getElementById("gallery-count");
  const galleryData = galleryItems.map((item) => ({
    src: item.querySelector("img").getAttribute("src"),
    alt: item.querySelector("img").alt,
    caption: item.querySelector(".gallery-caption").childNodes[0].textContent.trim()
  }));
  let galleryIndex = 0;

  function showGalleryItem(index) {
    galleryIndex = (index + galleryData.length) % galleryData.length;
    const item = galleryData[galleryIndex];
    galleryImage.src = item.src;
    galleryImage.alt = item.alt;
    galleryCaption.textContent = item.caption;
    galleryCount.textContent = `Imagen ${galleryIndex + 1} de ${galleryData.length}`;
  }

  galleryItems.forEach((item) => {
    item.addEventListener("click", () => {
      showGalleryItem(Number(item.dataset.galleryIndex));
      galleryDialog.showModal();
    });
  });
  document.getElementById("gallery-close").addEventListener("click", () => galleryDialog.close());
  document.getElementById("gallery-previous").addEventListener("click", () => showGalleryItem(galleryIndex - 1));
  document.getElementById("gallery-next").addEventListener("click", () => showGalleryItem(galleryIndex + 1));
  galleryDialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showGalleryItem(galleryIndex - 1);
    if (event.key === "ArrowRight") showGalleryItem(galleryIndex + 1);
  });

  const carousel = document.querySelector(".shorts-carousel");
  const stage = carousel.querySelector(".shorts-stage");
  const frames = [...stage.querySelectorAll(".short-frame")];
  const previews = frames.map((frame) => frame.querySelector(".short-preview"));
  const videoLinks = [...carousel.querySelectorAll(".short-link")];
  const videoCount = carousel.querySelector(".shorts-count");
  let currentVideo = 0;
  let activePlayer;

  const wrapVideo = (index) => (index + frames.length) % frames.length;

  function showVideo(index) {
    const focusWasOnStage = stage.contains(document.activeElement);
    if (activePlayer) {
      activePlayer.remove();
      previews[currentVideo].hidden = false;
      activePlayer = undefined;
    }

    currentVideo = wrapVideo(index);
    frames.forEach((frame, position) => {
      const isCurrent = position === currentVideo;
      const isPrevious = position === wrapVideo(currentVideo - 1);
      const isNext = position === wrapVideo(currentVideo + 1);
      const isVisible = isCurrent || isPrevious || isNext;
      frame.inert = !isVisible;
      if (isVisible) {
        frame.dataset.position = isCurrent ? "center" : isPrevious ? "previous" : "next";
      } else {
        delete frame.dataset.position;
      }
      previews[position].setAttribute("aria-label", `${isCurrent ? "Reproducir" : "Centrar"}: ${frame.dataset.videoLabel}`);
      videoLinks[position].hidden = !isCurrent;
    });
    videoCount.textContent = `${currentVideo + 1} / ${frames.length}`;
    if (focusWasOnStage) previews[currentVideo].focus({ preventScroll: true });
  }

  previews.forEach((preview, index) => {
    const thumbnail = preview.querySelector("img");
    const template = preview.nextElementSibling;
    thumbnail.addEventListener("error", () => { thumbnail.hidden = true; });
    if (thumbnail.complete && !thumbnail.naturalWidth) thumbnail.hidden = true;
    frames[index].hidden = false;
    preview.addEventListener("click", () => {
      if (index !== currentVideo) {
        showVideo(index);
        return;
      }
      activePlayer = template.content.firstElementChild.cloneNode();
      const url = new URL(activePlayer.src);
      url.searchParams.set("autoplay", "1");
      activePlayer.src = url.href;
      preview.hidden = true;
      preview.after(activePlayer);
      activePlayer.focus();
    });
  });

  carousel.querySelectorAll("[data-video-step]").forEach((control) => {
    control.addEventListener("click", () => showVideo(currentVideo + Number(control.dataset.videoStep)));
  });
  carousel.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showVideo(currentVideo + (event.key === "ArrowRight" ? 1 : -1));
  });
  showVideo(0);
  carousel.querySelector(".shorts-controls").hidden = false;

  refreshStoredRequests();
})();
