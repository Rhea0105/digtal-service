/* =========================================================
   Cake-Killing Party — shared behaviour
   Vanilla JS only. Every page loads this one file.
   - city choice in localStorage
   - live seat counts, localStorage sign-ups
   - detail drawer, sign-up modal, cancel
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

  var SIGNUP_KEY = "ckp.signups";
  var RING_CIRCUMFERENCE = 2 * Math.PI * 16; // r = 16 in the SVG

  /* ---------- storage ---------- */
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* storage can be blocked; the page still works for this visit */
    }
  }

  var state = {
    signups: load(SIGNUP_KEY, {})
  };

  if (!state.signups || typeof state.signups !== "object") state.signups = {};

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
    var base = parseInt(card.getAttribute("data-taken"), 10) || 0;
    var extra = state.signups[card.getAttribute("data-id")] ? 1 : 0;

    var taken = Math.min(seats, base + extra);
    return {
      seats: seats,
      taken: taken,
      left: seats - taken
    };
  }

  function paintCard(card) {
    var s = cardState(card);
    var id = card.getAttribute("data-id");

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

    if (id && state.signups[id]) card.setAttribute("data-signed", "true");
    else card.removeAttribute("data-signed");
  }

  function paintAllCards() {
    $$(".cake-card").forEach(paintCard);
  }

  /* ---------- list summary (Chengdu only) ---------- */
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
        " in Chengdu · <strong>" + seats + "</strong> " + seatWord(seats) + " left";
    }
  }

  /* ---------- detail drawer ---------- */
  var drawer = $("#detail-drawer");
  var signupDialog = $("#signup-dialog");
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

    updateDrawerState();
  }

  function updateDrawerState() {
    if (!activeCard) return;

    var data = activeCard.dataset;
    var s = cardState(activeCard);
    var signed = !!state.signups[data.id];
    var button = $("#drawer-signup");
    var cancel = $("#drawer-cancel");
    var status = $("#drawer-status");

    setSeatLine(s);

    if (button) button.classList.toggle("is-signed", signed);

    if (signed) {
      if (button) {
        button.disabled = true;
        button.innerHTML = 'Signed up ✓ · <span lang="zh-CN">已报名</span>';
      }
      if (status) status.textContent = "Your seat is held. Pay " + money(data.price) + " at the café · 到店付款";
      if (cancel) cancel.hidden = false;
    } else if (s.left <= 0) {
      if (button) {
        button.disabled = true;
        button.innerHTML = 'List is full · <span lang="zh-CN">加入候补</span>';
      }
      if (status) status.textContent = "All seats are taken. Open another list or ask the café for the waitlist.";
      if (cancel) cancel.hidden = true;
    } else {
      if (button) {
        button.disabled = false;
        button.innerHTML = 'Sign up · <span lang="zh-CN">报名</span>';
      }
      if (status) status.textContent = "";
      if (cancel) cancel.hidden = true;
    }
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

  /* ---------- sign-up ---------- */
  var signupForm = $("#signup-form");

  function openSignup() {
    if (!activeCard || !signupDialog) return;

    var data = activeCard.dataset;
    var subtitle = $("#signup-sub");
    var price = $("#signup-price");
    var error = $("#signup-error");

    if (subtitle) {
      subtitle.textContent = data.name + " · " + data.when + " · " + data.venue;
    }
    if (price) price.textContent = money(data.price);
    if (error) error.hidden = true;

    if (signupForm) signupForm.reset();
    openDialog(signupDialog);

    var nameField = $("#signup-name");
    if (nameField) window.setTimeout(function () { nameField.focus(); }, 60);
  }

  var signupButton = $("#drawer-signup");
  if (signupButton) {
    signupButton.addEventListener("click", function () {
      if (signupButton.disabled) return;
      openSignup();
    });
  }

  if (signupForm) {
    signupForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!activeCard) return;

      if (!signupForm.checkValidity()) {
        signupForm.reportValidity();
        return;
      }

      var formData = new FormData(signupForm);
      var name = String(formData.get("name") || "").trim();
      var contact = String(formData.get("contact") || "").trim();
      var notes = String(formData.get("notes") || "").trim();

      var data = activeCard.dataset;
      var id = data.id;
      var seats = parseInt(data.seats, 10) || 6;
      var base = parseInt(data.taken, 10) || 0;

      if (base + 1 > seats) {
        var error = $("#signup-error");
        if (error) {
          error.textContent = "This list just filled up. Try another list.";
          error.hidden = false;
        }
        return;
      }

      state.signups[id] = {
        name: name,
        contact: contact,
        notes: notes,
        cake: data.name,
        when: data.when,
        at: new Date().toISOString()
      };
      save(SIGNUP_KEY, state.signups);

      if (signupDialog) signupDialog.close();
      paintCard(activeCard);
      updateListCount();
      updateDrawerState();

      toast("You're in, " + name + " — one seat claimed. 报名成功");
      var close = $("[data-close-drawer]");
      if (close) close.focus({ preventScroll: true });
    });
  }

  var cancelButton = $("#drawer-cancel");
  if (cancelButton) {
    cancelButton.addEventListener("click", function () {
      if (!activeCard) return;
      delete state.signups[activeCard.dataset.id];
      save(SIGNUP_KEY, state.signups);
      paintCard(activeCard);
      updateListCount();
      updateDrawerState();
      toast("Sign-up cancelled · 已取消报名");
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

  var openListButton = $("[data-open-list]");
  var listDialog = $("#list-dialog");
  if (openListButton && listDialog) {
    openListButton.addEventListener("click", function () {
      openDialog(listDialog);
    });
  }

  /* ---------- demo forms (no backend) ---------- */
  $$("form[data-fake-form]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var scope = form.closest(".form-card") || form.closest("dialog") || form.parentElement;
      var success = scope ? scope.querySelector(".form-success") : null;

      form.hidden = true;
      if (success) success.hidden = false;

      var message = form.getAttribute("data-toast") || "Sent — thank you. 已收到";
      toast(message);

      /* keep the values out of the way once the fake confirmation shows */
      form.reset();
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
