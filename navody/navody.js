/* Návody AI Učenia: spoločný skript. Stránky fungujú aj bez neho (vidno obe časti ChatGPT aj Claude,
   zadania sa dajú označiť a skopírovať ručne). Nič sa neukladá do prehliadača ani neposiela von. */
(function(){
  "use strict";

  var d = document;
  var koren = d.documentElement;
  var bezPohybu = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- hlavička: po odrolovaní z vrchu dostane podklad ---------- */
  var top = d.getElementById("top");
  var vrch = d.getElementById("vrch");
  if (top && vrch && "IntersectionObserver" in window){
    new IntersectionObserver(function(ev){
      top.classList.toggle("is-stuck", !ev[0].isIntersecting);
    }).observe(vrch);
  }

  /* ---------- prepínač ChatGPT / Claude: platí pre celý návod naraz ---------- */
  var prepinace = d.querySelectorAll("[data-prepni]");
  function nastavNastroj(ktory){
    koren.setAttribute("data-ai", ktory);
    prepinace.forEach(function(b){
      b.setAttribute("aria-pressed", b.getAttribute("data-prepni") === ktory ? "true" : "false");
    });
  }
  if (prepinace.length){
    nastavNastroj(koren.getAttribute("data-ai") === "claude" ? "claude" : "chatgpt");
    prepinace.forEach(function(b){
      b.addEventListener("click", function(){
        var ktory = b.getAttribute("data-prepni");
        if (koren.getAttribute("data-ai") === ktory) return;
        /* tlačidlo, na ktoré človek klikol, ostane na tom istom mieste obrazovky, aj keď sa zmení výška častí nad ním */
        var pred = b.getBoundingClientRect().top;
        nastavNastroj(ktory);
        var po = b.getBoundingClientRect().top;
        if (po !== pred){
          /* okamžite, nie plynule: stránka má inak zapnuté plynulé rolovanie */
          koren.style.scrollBehavior = "auto";
          window.scrollBy(0, po - pred);
          koren.style.scrollBehavior = "";
        }
        /* odkaz s #claude alebo #chatgpt otvorí návod rovno pre ten nástroj */
        if (history.replaceState) history.replaceState(null, "", "#" + ktory);
      });
    });
    window.addEventListener("hashchange", function(){
      var h = location.hash.slice(1);
      if (h === "claude" || h === "chatgpt") nastavNastroj(h);
    });
  }

  /* ---------- skopírovanie zadania ---------- */
  var stav = d.getElementById("stav");
  function oznam(text){ if (stav) stav.textContent = text; }

  d.querySelectorAll("[data-kopiruj]").forEach(function(btn){
    var ciel = d.getElementById(btn.getAttribute("data-kopiruj"));
    if (!ciel) return;
    var povodny = btn.textContent;
    var casovac = null;

    function hotovo(){
      btn.textContent = "Skopírované";
      btn.classList.add("is-ok");
      oznam("Text je skopírovaný do schránky.");
      clearTimeout(casovac);
      casovac = setTimeout(function(){
        btn.textContent = povodny;
        btn.classList.remove("is-ok");
        oznam("");
      }, 2600);
    }
    function oznacText(){
      /* schránka nie je dostupná: text aspoň označíme, človek ho skopíruje klávesmi */
      var vyber = window.getSelection && window.getSelection();
      if (!vyber || !d.createRange) return;
      var rozsah = d.createRange();
      rozsah.selectNodeContents(ciel);
      vyber.removeAllRanges();
      vyber.addRange(rozsah);
      var klaves = /Mac|iPhone|iPad/.test(navigator.platform || "") ? "Cmd+C" : "Ctrl+C";
      btn.textContent = "Označené, stlačte " + klaves;
      oznam("Text je označený, skopírujte ho klávesmi " + klaves + ".");
      clearTimeout(casovac);
      casovac = setTimeout(function(){ btn.textContent = povodny; }, 4000);
    }
    function zaloha(text){
      var ta = d.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      d.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = d.execCommand("copy"); } catch (e) {}
      ta.remove();
      if (ok) hotovo(); else oznacText();
    }

    btn.addEventListener("click", function(){
      /* do schránky ide čistý text: bez pevných medzier a bez prázdnych riadkov na okrajoch */
      var text = ciel.textContent.replace(/ /g, " ").replace(/^\s+|\s+$/g, "");
      if (navigator.clipboard && window.isSecureContext){
        navigator.clipboard.writeText(text).then(hotovo, function(){ zaloha(text); });
      } else {
        zaloha(text);
      }
    });
  });

  /* ---------- pri rolovaní: uzly časovej osi sa vyfarbujú a obsah vľavo zvýrazní časť, ktorú práve čítate ---------- */
  var kroky = Array.prototype.slice.call(d.querySelectorAll(".cas__krok"));
  var odkazy = Array.prototype.slice.call(d.querySelectorAll(".obsah a[href^='#']"));
  var casti = odkazy.map(function(a){
    return { a: a, el: d.getElementById(a.getAttribute("href").slice(1)) };
  }).filter(function(c){ return c.el; });

  function oznacKroky(){
    /* krok je vyfarbený, len čo jeho začiatok prejde nad spodnú tretinu obrazovky; platí aj pri skoku cez odkaz */
    var hranica = window.innerHeight * 0.7;
    kroky = kroky.filter(function(k){
      if (k.getBoundingClientRect().top < hranica){ k.classList.add("is-in"); return false; }
      return true;
    });
  }
  function oznacCast(){
    if (!casti.length) return;
    var tu = casti[0];
    casti.forEach(function(c){ if (c.el.getBoundingClientRect().top <= 150) tu = c; });
    if (window.innerHeight + window.pageYOffset >= d.documentElement.scrollHeight - 4) tu = casti[casti.length - 1];
    casti.forEach(function(c){
      var je = c === tu;
      c.a.classList.toggle("is-tu", je);
      if (je) c.a.setAttribute("aria-current", "location"); else c.a.removeAttribute("aria-current");
    });
  }

  if (kroky.length || casti.length){
    var caka = false;
    var priRolovani = function(){
      caka = false;
      if (kroky.length) oznacKroky();
      oznacCast();
    };
    var naplanuj = function(){
      if (caka) return;
      caka = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(priRolovani); else setTimeout(priRolovani, 50);
    };
    window.addEventListener("scroll", naplanuj, { passive: true });
    window.addEventListener("resize", naplanuj);
    if (bezPohybu) kroky.forEach(function(k){ k.classList.add("is-in"); });
    priRolovani();
  }
})();
