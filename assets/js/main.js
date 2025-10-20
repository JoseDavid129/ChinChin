const STORAGE_KEY = "licor-cart-items";
const THEME_KEY = "chinchin-theme";
const DEFAULT_THEME = "light";

const messages = {
    add: (product) => `${product} agregado al carrito.`,
    removed: (product) => `${product} eliminado del carrito.`,
    removedFallback: "Producto eliminado.",
    cleared: "Carrito vaciado.",
    addBeforePay: "Agrega productos antes de simular el pago.",
    paid: (name) => `Tu pedido fue pagado, pero en realidad no. Gracias ${name} por probar.`,
    toastPaid: "Simulamos el pago. Gracias por tu compra!",
    defaultName: "amigo",
};

const cartCountEls = document.querySelectorAll("[data-cart-count]");
const toast = document.querySelector(".cart-toast");
const addButtons = document.querySelectorAll(".product-add");
const cartList = document.querySelector(".cart-items");
const cartTotal = document.querySelector("[data-cart-total]");
const cartEmpty = document.querySelector(".cart-empty");
const cartMessage = document.querySelector(".cart-message");
const cartClearBtn = document.querySelector(".cart-clear");
const cartForm = document.querySelector(".cart-form");
const themeButtons = document.querySelectorAll("[data-theme-value]");
const siteFooters = document.querySelectorAll(".site-footer");
const navLinks = document.querySelectorAll(".main-nav a[data-nav]");
const animatedRegistry = new WeakSet();

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=200&q=60";

function registerClickAnimation(element) {
    if (!element || !element.classList || !element.classList.contains("animate-click")) {
        return;
    }
    if (animatedRegistry.has(element)) {
        return;
    }
    element.addEventListener("click", () => {
        element.classList.remove("is-clicked");
        void element.offsetWidth;
        element.classList.add("is-clicked");
    });
    animatedRegistry.add(element);
}

function attachDragScroll(container) {
    let pointerId = null;
    let startX = 0;
    let scrollStart = 0;

    const onPointerDown = (event) => {
        if (event.target.closest("button") || event.target.closest("a")) {
            return;
        }
        pointerId = event.pointerId;
        startX = event.clientX;
        scrollStart = container.scrollLeft;
        container.classList.add("is-dragging");
        try {
            container.setPointerCapture(pointerId);
        } catch (error) {
        }
    };

    const onPointerMove = (event) => {
        if (pointerId === null) {
            return;
        }
        event.preventDefault();
        const delta = event.clientX - startX;
        container.scrollLeft = scrollStart - delta;
    };

    const endDrag = (event) => {
        if (pointerId === null) {
            return;
        }
        if (event && event.pointerId !== undefined && event.pointerId !== pointerId) {
            return;
        }
        container.classList.remove("is-dragging");
        try {
            container.releasePointerCapture(pointerId);
        } catch (error) {
        }
        pointerId = null;
    };

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", endDrag);
    container.addEventListener("pointercancel", endDrag);
    container.addEventListener("pointerleave", endDrag);
}

function applyTheme(theme) {
    const value = theme === "dark" ? "dark" : "light";
    document.body.dataset.theme = value;
    document.documentElement.setAttribute("data-theme", value);
    siteFooters.forEach((footer) => footer.classList.toggle("is-light", value === "light"));
    themeButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.themeValue === value);
    });
    try {
        localStorage.setItem(THEME_KEY, value);
    } catch (error) {
        console.warn("No se pudo guardar el tema seleccionado.", error);
    }
}

function initTheme() {
    let stored = null;
    try {
        stored = localStorage.getItem(THEME_KEY);
    } catch (error) {
        console.warn("No se pudo leer el tema almacenado.", error);
    }
    applyTheme(stored || DEFAULT_THEME);
}

initTheme();

themeButtons.forEach((button) => {
    registerClickAnimation(button);
    button.addEventListener("click", () => applyTheme(button.dataset.themeValue || DEFAULT_THEME));
});

let toastTimeoutId = null;
let items = loadItems();

function loadItems() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn("No se pudo leer el carrito desde el almacenamiento local.", error);
        return [];
    }
}

function saveItems() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
        console.warn("No se pudo guardar el carrito en el almacenamiento local.", error);
    }
}

function formatCurrency(value) {
    return value.toLocaleString("es-ES", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateCartCount() {
    cartCountEls.forEach((element) => {
        element.textContent = items.length;
    });
}

function renderCart() {
    if (!cartList) {
        return;
    }

    cartList.innerHTML = "";

    items.forEach((item, index) => {
        const listItem = document.createElement("li");
        listItem.className = "cart-item";

        const image = document.createElement("img");
        image.src = item.image || FALLBACK_IMAGE;
        image.alt = item.name || "Producto";

        const body = document.createElement("div");
        body.className = "cart-item-body";

        const title = document.createElement("strong");
        title.textContent = item.name || "Producto";

        const priceTag = document.createElement("span");
        priceTag.className = "cart-item-price";
        priceTag.textContent = `$${formatCurrency(Number(item.price) || 0)}`;

        body.append(title, priceTag);

        const removeBtn = document.createElement("button");
        removeBtn.className = "cart-remove animate-click";
        removeBtn.type = "button";
        removeBtn.dataset.index = String(index);
        removeBtn.textContent = "Quitar";
        registerClickAnimation(removeBtn);

        listItem.append(image, body, removeBtn);
        cartList.appendChild(listItem);
    });

    if (cartTotal) {
        const total = items.reduce((sum, item) => sum + item.price, 0);
        cartTotal.textContent = formatCurrency(total);
    }

    if (cartEmpty) {
        cartEmpty.style.display = items.length ? "none" : "block";
    }
}

function showToast(message) {
    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.classList.add("is-visible");

    if (toastTimeoutId) {
        clearTimeout(toastTimeoutId);
    }

    toastTimeoutId = setTimeout(() => {
        toast?.classList.remove("is-visible");
        toastTimeoutId = null;
    }, 2600);
}

function setItems(nextItems, feedbackMessage) {
    items = nextItems;
    saveItems();
    updateCartCount();
    renderCart();

    if (feedbackMessage) {
        showToast(feedbackMessage);
    }

    if (cartMessage) {
        cartMessage.textContent = "";
    }
}

function handleAddToCart(button) {
    button.addEventListener("click", () => {
        const card = button.closest(".product-card");
        const name = button.dataset.name || card?.querySelector("h3")?.textContent?.trim() || "Producto";
        const price = Number(button.dataset.price);
        const image = card?.querySelector("img")?.src || FALLBACK_IMAGE;

        if (Number.isNaN(price)) {
            return;
        }

        setItems([...items, { name, price, image }], messages.add(name));
    });
}

function handleCartRemoval(event) {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }

    if (!target.classList.contains("cart-remove")) {
        return;
    }

    const index = Number(target.dataset.index);
    if (Number.isNaN(index)) {
        return;
    }

    const removed = items[index];
    const next = items.filter((_, itemIndex) => itemIndex !== index);
    setItems(next, removed ? messages.removed(removed.name) : messages.removedFallback);
}

function handleCartClear() {
    if (!items.length) {
        return;
    }

    setItems([], messages.cleared);
}

function handleCartSubmit(event) {
    event.preventDefault();

    if (!items.length) {
        if (cartMessage) {
            cartMessage.textContent = messages.addBeforePay;
        }
        return;
    }

    const formData = new FormData(cartForm);
    const rawContact = formData.get("email") || formData.get("name");
    const friendlyName = typeof rawContact === "string" && rawContact.trim() ? rawContact.trim().split("@")[0] : messages.defaultName;

    if (cartMessage) {
        cartMessage.textContent = messages.paid(friendlyName);
    }
    showToast(messages.toastPaid);

    cartForm?.reset();
}

addButtons.forEach(handleAddToCart);
document.querySelectorAll(".animate-click").forEach(registerClickAnimation);
document.querySelectorAll("[data-draggable]").forEach((container) => attachDragScroll(container));

if (cartList) {
    cartList.addEventListener("click", handleCartRemoval);
}

if (cartClearBtn) {
    cartClearBtn.addEventListener("click", handleCartClear);
    registerClickAnimation(cartClearBtn);
}

if (cartForm) {
    cartForm.addEventListener("submit", handleCartSubmit);
}

updateCartCount();
renderCart();
