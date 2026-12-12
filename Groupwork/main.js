/* =========================================================
   Cake-Killing Party — shared behaviour
   Vanilla JS only. Every page loads this one file.
   - seat progress, detail drawer, share link
   - dialog focus handling, toast, image fade-in
   ========================================================= */
(function () {
  "use strict";

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };

  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var RING_CIRCUMFERENCE = 2 * Math.PI * 16; // r = 16 in the SVG

  /* ---------- small helpers ---------- */
  function money(value) {
    return "¥" + value;
  }

  function seatWord(n) {
    return n === 1 ? "seat" : "seats";
  }

  function listWord(n) {
    return n === 1 ? "cake list" : "cake lists";
  }

  var toastTimer;
  var dialogStack = [];

  function topDialog() {
    for (var i = dialogStack.length - 1; i >= 0; i -= 1) {
      if (dialogStack[i].open) return dialogStack[i];
    }
    return null;
  }

  function toast(message) {
    var el = $("#toast");
    if (!el) return;

    /* Dialogs sit in the browser's top layer, so a toast left in <body>
       would be dimmed by the backdrop. Move it into the topmost dialog. */
    var host = topDialog();
    if (host && el.parentElement !== host) {
      host.appendChild(el);
    } else if (!host && el.parentElement !== document.body) {
      document.body.appendChild(el);
    }

    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2800);
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");

    /* bring it to the top of our own stack, even if re-opened */
    var at = dialogStack.indexOf(dialog);
    if (at > -1) dialogStack.splice(at, 1);
    dialogStack.push(dialog);

    document.body.classList.add("no-scroll");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(area);
    });
  }

  /* ---------- seat maths ---------- */
  function cardState(card) {
    var seats = parseInt(card.getAttribute("data-seats"), 10) || 6;
    var taken = parseInt(card.getAttribute("data-taken"), 10) || 0;
    taken = Math.min(seats, taken);

    return {
      seats: seats,
      taken: taken,
      left: seats - taken
    };
  }

  function paintCard(card) {
    var s = cardState(card);

    $$(".ring-fill", card).forEach(function (circle) {
      var offset = RING_CIRCUMFERENCE * (1 - s.taken / s.seats);
      circle.setAttribute("stroke-dashoffset", offset.toFixed(1));
    });

    $$(".ring-num", card).forEach(function (label) {
      label.textContent = s.taken + "/" + s.seats;
    });

    $$(".ring", card).forEach(function (ring) {
      ring.setAttribute("aria-label", s.taken + " of " + s.seats + " seats taken");
    });

    var badge = $(".seats-badge", card);
    if (badge) {
      badge.textContent = s.left > 0
        ? s.left + " " + seatWord(s.left) + " left"
        : "Full · waitlist";
    }
  }

  function paintAllCards() {
    $$(".cake-card").forEach(paintCard);
  }

  /* ---------- list summary ---------- */
  var grid = $("#cake-grid");
  var cards = grid ? $$(".cake-card", grid) : [];

  function updateListCount() {
    if (!grid) return;

    var seats = 0;
    cards.forEach(function (card) {
      seats += cardState(card).left;
    });

    var count = $("#result-count");
    if (count) {
      count.innerHTML = "<strong>" + cards.length + "</strong> " + listWord(cards.length) +
        " · <strong>" + seats + "</strong> " + seatWord(seats) + " left";
    }
  }

  /* ---------- detail drawer ---------- */
  var drawer = $("#detail-drawer");
  var activeCard = null;
  var lastTrigger = null;

  function fillDrawer(card) {
    var data = card.dataset;
    var s = cardState(card);
    var img = $("img", card);

    var set = function (id, value) {
      var el = $("#" + id);
      if (el) el.textContent = value;
    };

    var image = $("#drawer-img");
    if (image && img) {
      image.src = img.getAttribute("src");
      image.alt = img.getAttribute("alt") || "";
    }

    set("drawer-brand", (data.brand || "") + " · " + (data.city || ""));
    set("drawer-title", data.name || "");
    set("drawer-note", data.note || "");
    set("drawer-flavour", (data.flavour || "") + " · serves " + s.seats);
    set("drawer-allergens", data.allergens || "Ask the café");
    set("drawer-venue", (data.venue || "") + " · " + (data.distance || ""));
    set("drawer-when", data.when || "");
    set("drawer-cutoff", data.cutoff || "");
    set("drawer-takeaway", data.takeaway === "yes"
      ? "Allowed — boxes at the café"
      : "Dine-in only");
    set("drawer-aa", money(data.whole) + " whole cake ÷ " + s.seats +
      " seats = " + money(data.price) + " each. Drinks are separate.");
    set("drawer-perhead", money(data.price));
    set("drawer-badge", s.left > 0 ? s.left + " " + seatWord(s.left) + " left" : "Full · waitlist");

    setSeatLine(s);
  }

  function setSeatLine(s) {
    var seatsEl = $("#drawer-seats");
    if (seatsEl) {
      seatsEl.textContent = s.taken + "/" + s.seats + " taken · " + s.left + " left";
    }
    var badge = $("#drawer-badge");
    if (badge) {
      badge.textContent = s.left > 0 ? s.left + " " + seatWord(s.left) + " left" : "Full · waitlist";
    }
  }

  function openDrawer(card, trigger) {
    if (!drawer) return;
    activeCard = card;
    lastTrigger = trigger || null;
    fillDrawer(card);
    if (!drawer.open) openDialog(drawer);
  }

  $$(".cake-card").forEach(function (card) {
    var link = $(".card-link", card);
    if (!link) return;

    link.addEventListener("click", function (event) {
      /* On the Order Square the card opens the drawer; on the home page it
         travels to the Order Square with a deep link instead. */
      if (!grid) return;
      event.preventDefault();
      openDrawer(card, link);
    });
  });

  if (drawer) {
    $$("[data-close-drawer]").forEach(function (button) {
      button.addEventListener("click", function () {
        drawer.close();
      });
    });

    drawer.addEventListener("click", function (event) {
      if (event.target === drawer) drawer.close();
    });

    drawer.addEventListener("close", function () {
      if (lastTrigger) {
        lastTrigger.focus({ preventScroll: true });
        lastTrigger = null;
      }
      activeCard = null;
    });
  }

  var shareButton = $("#drawer-share");
  if (shareButton) {
    shareButton.addEventListener("click", function () {
      if (!activeCard) return;
      var base = window.location.href.split("?")[0].split("#")[0];
      var link = base + "?cake=" + encodeURIComponent(activeCard.dataset.id);

      copyText(link).then(function () {
        toast("Link copied — send it to a friend. 链接已复制");
      }).catch(function () {
        window.prompt("Copy this link", link);
      });
    });
  }

  /* ---------- dialogs: shared behaviour ---------- */
  $$("dialog").forEach(function (dialog) {
    if (dialog.id === "detail-drawer") return;

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
  });

  $$("[data-close-dialog]").forEach(function (button) {
    button.addEventListener("click", function () {
      var dialog = button.closest("dialog");
      if (dialog) dialog.close();
    });
  });

  $$("dialog").forEach(function (dialog) {
    dialog.addEventListener("close", function () {
      var at = dialogStack.indexOf(dialog);
      if (at > -1) dialogStack.splice(at, 1);
      if (!$$("dialog[open]").length) document.body.classList.remove("no-scroll");
    });
  });

  /* ---------- image fade-in (200ms, no flicker) ---------- */
  $$("img").forEach(function (img) {
    if (img.complete) return;
    img.style.opacity = "0";
    img.style.transition = "opacity .2s ease";
    img.addEventListener("load", function () {
      img.style.opacity = "1";
    }, { once: true });
  });

  /* ---------- boot ---------- */
  var params = new URLSearchParams(window.location.search);

  paintAllCards();
  updateListCount();

  var cakeParam = params.get("cake");
  if (cakeParam && grid) {
    var target = cards.filter(function (card) {
      return card.getAttribute("data-id") === cakeParam;
    })[0];

    if (target) openDrawer(target, $(".card-link", target));
  }
})();
