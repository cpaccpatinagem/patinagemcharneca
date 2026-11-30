/* ==========================================================================
   CPACC — Interações e animações
   Sem dependências. Tudo respeita prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------------
     1. Header — encolhe ao scroll e esconde-se ao descer
     ------------------------------------------------------------------ */
  function initHeader() {
    var header = $("[data-header]");
    if (!header) return;
    var last = 0;
    var menu = $("[data-menu]");

    onScroll(function (y) {
      header.classList.toggle("is-stuck", y > 40);

      var menuOpen = menu && menu.classList.contains("is-open");
      var goingDown = y > last && y > 300;
      header.classList.toggle("is-hidden", goingDown && !menuOpen);
      last = y;
    });
  }

  /* ------------------------------------------------------------------
     1b. Atalho para a pré-inscrição
     ------------------------------------------------------------------ */
  function initCtaRapido() {
    var cta = $("[data-cta-rapido]");
    if (!cta) return;

    var header = $("[data-header]");
    var menu = $("[data-menu]");
    var ecraLargo = window.matchMedia("(min-width: 1080px)");

    // Duas zonas onde o atalho estorva: a faixa de pré-inscrição, onde seria
    // redundante e taparia o formulário, e o fim do rodapé, onde tapava a
    // linha do copyright e o link da privacidade. Guardamos o estado de cada
    // uma em vez de um contador, para não haver desvios se o observador
    // repetir uma entrada.
    var zonas = [$(".cta-band"), $(".footer__bottom")].filter(Boolean);
    var aVista = zonas.map(function () { return false; });
    function estorva() { return aVista.indexOf(true) !== -1; }

    if (zonas.length && "IntersectionObserver" in window) {
      var observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          aVista[zonas.indexOf(e.target)] = e.isIntersecting;
        });
        atualizar(window.scrollY);
      });
      zonas.forEach(function (z) { observador.observe(z); });
    }

    function atualizar(y) {
      var passouOHeroi = y > window.innerHeight * 0.6;
      // Nos ecrãs largos o cabeçalho já leva o botão: o atalho só faz falta
      // quando o cabeçalho se esconde, ao descer.
      var faltaBotao = ecraLargo.matches
        ? header && header.classList.contains("is-hidden")
        : true;
      var menuAberto = menu && menu.classList.contains("is-open");

      cta.classList.toggle(
        "is-visible",
        passouOHeroi && faltaBotao && !estorva() && !menuAberto
      );
    }

    onScroll(atualizar);
    if (ecraLargo.addEventListener) {
      ecraLargo.addEventListener("change", function () { atualizar(window.scrollY); });
    }
    // O menu móvel abre e fecha sem scroll nenhum pelo meio.
    if (menu) {
      menu.addEventListener("transitionend", function () { atualizar(window.scrollY); });
    }
  }

  /* ------------------------------------------------------------------
     1c. Cortina de navegação
     ------------------------------------------------------------------ */
  function initCortina() {
    var cortina = $("[data-cortina]");
    if (!cortina) return;

    // Rede de segurança da metade da entrada. A animação de saída é CSS, e o
    // browser só a faz correr quando pinta frames: num separador em segundo
    // plano, com poupança de bateria ou num equipamento a arrastar-se, pode
    // nem começar e a cortina fica a tapar a página. O setTimeout dispara
    // mesmo assim, e tirar a classe devolve a cortina ao estado escondido.
    if (document.documentElement.classList.contains("cortina-a-sair")) {
      setTimeout(function () {
        document.documentElement.classList.remove("cortina-a-sair");
      }, 2000);
    }

    if (reduceMotion) return;

    document.addEventListener("click", function (e) {
      // Clique com cmd, ctrl, shift ou do meio abre noutro separador: é o
      // browser que manda, não nós.
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!e.target || !e.target.closest) return;

      var link = e.target.closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      var url;
      try { url = new URL(link.href, location.href); } catch (err) { return; }

      // Fora daqui ficam mailto:, tel:, outros sites e as âncoras da própria
      // página, que não mudam de documento nenhum.
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;

      e.preventDefault();
      // A bandeira diz à página seguinte que deve abrir já tapada. Quem a lê é
      // o script no <head>, antes da primeira pintura, para não haver um
      // relance da página nova antes da cortina.
      try { sessionStorage.setItem("cpacc-cortina", "1"); } catch (err) {}

      cortina.classList.add("is-a-entrar");
      setTimeout(function () { location.href = url.href; }, 680);
    });

    // Voltar atrás traz a página do cache do browser tal como ficou - ou seja,
    // com a cortina ainda por cima. Sem isto, ficava tapada.
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      cortina.classList.remove("is-a-entrar");
      document.documentElement.classList.remove("cortina-a-sair");
    });
  }

  /* ------------------------------------------------------------------
     2. Menu móvel
     ------------------------------------------------------------------ */
  function initMenu() {
    var burger = $("[data-burger]");
    var menu = $("[data-menu]");
    if (!burger || !menu) return;

    var links = $$("a", menu);

    function setOpen(open) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("is-locked", open);
      if (open) {
        $("[data-header]").classList.remove("is-hidden");
        // O foco entra no menu depois de a cortina abrir; sem isto o Tab
        // continuava a percorrer a página escondida por baixo.
        setTimeout(function () { if (links[0]) links[0].focus(); }, reduceMotion ? 0 : 200);
      }
    }

    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });

    links.forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("keydown", function (e) {
      if (!menu.classList.contains("is-open")) return;

      if (e.key === "Escape") {
        setOpen(false);
        burger.focus();
        return;
      }

      // Enquanto o menu está aberto, o Tab anda em ciclo entre o botão e
      // os links do menu, e nunca sai para o conteúdo tapado.
      if (e.key === "Tab") {
        var ring = [burger].concat(links);
        var i = ring.indexOf(document.activeElement);
        if (i === -1) { e.preventDefault(); ring[0].focus(); return; }
        if (e.shiftKey && i === 0) { e.preventDefault(); ring[ring.length - 1].focus(); }
        else if (!e.shiftKey && i === ring.length - 1) { e.preventDefault(); ring[0].focus(); }
      }
    });
  }

  /* ------------------------------------------------------------------
     3. Revelação ao scroll — fade + translate, com escalonamento
     ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$("[data-reveal]");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    // Escalonamento automático dentro de contentores marcados
    $$("[data-stagger]").forEach(function (group) {
      var step = parseInt(group.getAttribute("data-stagger"), 10) || 90;
      $$("[data-reveal]", group).forEach(function (el, i) {
        el.style.setProperty("--reveal-delay", i * step + "ms");
      });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     4. Contadores animados
     ------------------------------------------------------------------ */
  function initCounters() {
    var nums = $$("[data-count]");
    if (!nums.length) return;

    // Contadores "desde uma data" (data-since="1999-10-28") calculam os anos
    // completos até hoje, para não ser preciso mudar o número a cada época.
    // O valor escrito no HTML fica como reserva para quem não tem JS.
    nums.forEach(function (el) {
      var since = el.getAttribute("data-since");
      if (!since) return;
      var start = new Date(since);
      var now = new Date();
      var years = now.getFullYear() - start.getFullYear();
      var beforeAnniversary = now.getMonth() < start.getMonth()
        || (now.getMonth() === start.getMonth() && now.getDate() < start.getDate());
      if (beforeAnniversary) years -= 1;
      el.setAttribute("data-count", String(years));
      el.textContent = (el.getAttribute("data-prefix") || "") + years + (el.getAttribute("data-suffix") || "");
    });

    // O HTML traz o valor real (para leitores de ecrã, motores de busca e
    // quem não tem JS). Só se vai animar é que se parte do zero.
    if (!reduceMotion && "IntersectionObserver" in window) {
      nums.forEach(function (el) {
        el.textContent = (el.getAttribute("data-prefix") || "") + "0";
        // As figuras ao lado do número partem do estado final no HTML. Só
        // se armam aqui, quando se sabe que há animação para correr.
        var stat = statDe(el);
        if (stat) stat.classList.add("is-armed");
      });
    }

    function statDe(el) {
      return el.closest ? el.closest(".stat") : null;
    }

    function run(el) {
      var stat = statDe(el);
      if (stat) {
        stat.classList.add("is-on");
        // O globo dá uma volta curta ao aparecer e depois assenta. Fica
        // abaixo dos cinco segundos da WCAG 2.2.2, que é o limite a partir
        // do qual movimento automático precisaria de um botão para parar.
        // Com o rato por cima volta a andar, e aí é movimento pedido.
        if (!reduceMotion && stat.querySelector(".vis__lon")) {
          stat.classList.add("is-girar");
          setTimeout(function () { stat.classList.remove("is-girar"); }, 4200);
        }
      }
      var target = parseFloat(el.getAttribute("data-count"));
      var prefix = el.getAttribute("data-prefix") || "";
      var suffix = el.getAttribute("data-suffix") || "";
      if (reduceMotion) { el.textContent = prefix + target + suffix; return; }

      var dur = 1600;
      var t0 = null;
      function frame(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = prefix + Math.round(target * eased) + (p === 1 ? suffix : "");
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    if (!("IntersectionObserver" in window)) { nums.forEach(run); return; }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    nums.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     5. Parallax do hero + esbatimento do conteúdo
     ------------------------------------------------------------------ */
  function initHeroParallax() {
    var hero = $("[data-hero]");
    if (!hero || reduceMotion) return;

    var media = $("[data-hero-media]", hero);
    var content = $("[data-hero-content]", hero);
    var small = window.matchMedia("(max-width: 767px)");

    onScroll(function (y) {
      // Em ecrãs pequenos o scroll do sistema já tem inércia própria; o
      // parallax ficava a lutar com ela. Limpa-se o que possa ter ficado
      // de uma largura maior.
      if (small.matches) {
        if (media) media.style.transform = "";
        if (content) { content.style.transform = ""; content.style.opacity = ""; }
        return;
      }
      var h = hero.offsetHeight;
      if (y > h) return;
      var p = y / h;
      if (media) media.style.transform = "translate3d(0," + (y * 0.32) + "px,0) scale(" + (1 + p * 0.06) + ")";
      if (content) {
        content.style.transform = "translate3d(0," + (y * 0.14) + "px,0)";
        content.style.opacity = String(Math.max(0, 1 - p * 1.5));
      }
      hero.classList.toggle("is-scrolled", y > 60);
    });
  }

  /* ------------------------------------------------------------------
     6. Brilho dourado que segue o rato nos cartões
     ------------------------------------------------------------------ */
  function initCardGlow() {
    if (reduceMotion || window.matchMedia("(hover: none)").matches) return;
    $$(".card, .slot").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ------------------------------------------------------------------
     7. Acordeão de FAQ
     ------------------------------------------------------------------ */
  function initFaq() {
    var uid = 0;

    function panelOf(btn) { return btn.nextElementSibling; }

    function setOpen(btn, open) {
      var panel = panelOf(btn);
      var inner = panel.firstElementChild;
      btn.setAttribute("aria-expanded", String(open));

      // Um painel pode ser fechado a meio de se estar a abrir - basta clicar
      // noutra pergunta. Se o ouvinte da abertura ficar pendurado, dispara no
      // fim da animação de FECHO e repõe height:auto num painel já fechado:
      // fica um vazio do tamanho da resposta, invisível mas a ocupar espaço.
      if (panel._aoAbrir) {
        panel.removeEventListener("transitionend", panel._aoAbrir);
        panel._aoAbrir = null;
      }

      if (reduceMotion) {
        panel.classList.toggle("is-open", open);
        panel.style.height = open ? "auto" : "0px";
        return;
      }

      if (open) {
        panel.classList.add("is-open");
        panel.style.height = inner.offsetHeight + "px";
        // depois da transição, "auto" para acompanhar mudanças de largura
        panel._aoAbrir = function (e) {
          if (e.propertyName !== "height") return;
          if (!panel.classList.contains("is-open")) return;
          panel.style.height = "auto";
          panel.removeEventListener("transitionend", panel._aoAbrir);
          panel._aoAbrir = null;
        };
        panel.addEventListener("transitionend", panel._aoAbrir);
      } else {
        // De "auto" para um valor fixo antes de fechar, senão não há o que animar.
        // O void força o recálculo de layout, para que a transição arranque
        // a partir da altura real e não do valor anterior.
        panel.style.height = panel.scrollHeight + "px";
        void panel.offsetHeight;
        panel.classList.remove("is-open");
        panel.style.height = "0px";
      }
    }

    $$("[data-faq] .faq__q").forEach(function (btn) {
      var panel = panelOf(btn);
      if (!panel) return;

      // Liga botão e painel para leitores de ecrã
      if (!panel.id) panel.id = "faq-painel-" + (++uid);
      btn.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", btn.id || (btn.id = "faq-pergunta-" + uid));

      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        var group = btn.closest("[data-faq]");

        // mantém apenas uma resposta aberta de cada vez
        if (!open && group) {
          $$(".faq__q[aria-expanded='true']", group).forEach(function (other) {
            setOpen(other, false);
          });
        }
        setOpen(btn, !open);
      });
    });

    // Se a janela mudar de largura, o painel aberto reajusta-se sozinho
    // porque fica em height:auto — nada a fazer aqui.
  }

  /* ------------------------------------------------------------------
     7b. Linha do percurso — desenha-se com o scroll
     ------------------------------------------------------------------ */
  function initPathLine() {
    var path = $("[data-path]");
    if (!path) return;
    if (reduceMotion) { path.style.setProperty("--path-p", "1"); return; }

    onScroll(function () {
      var r = path.getBoundingClientRect();
      var vh = window.innerHeight;
      // Começa quando o topo passa os 85% do ecrã; acaba ao fim de uma
      // distância nunca maior do que 60% do ecrã, para não arrastar.
      var span = Math.min(r.height, vh * 0.6);
      var p = (vh * 0.85 - r.top) / span;
      path.style.setProperty("--path-p", String(Math.min(1, Math.max(0, p))));
    });
  }

  /* ------------------------------------------------------------------
     7c. Brilho único nos botões dourados quando entram no ecrã
     ------------------------------------------------------------------ */
  function initShine() {
    var btns = $$(".btn--gold");
    if (!btns.length || reduceMotion || !("IntersectionObserver" in window)) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        // Espera que a entrada do botão termine antes de brilhar
        setTimeout(function () { entry.target.classList.add("is-shine"); }, 700);
      });
    }, { threshold: 0.9 });

    btns.forEach(function (b) { io.observe(b); });
  }

  /* ------------------------------------------------------------------
     8. Barra de progresso de leitura
     ------------------------------------------------------------------ */
  function initProgress() {
    var bar = $("[data-progress]");
    if (!bar) return;
    onScroll(function (y) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
    });
  }

  /* ------------------------------------------------------------------
     9. Vídeo do hero — som e pausa quando fora de vista
     ------------------------------------------------------------------ */
  function initHeroVideo() {
    var video = $("[data-hero-video]");
    if (!video) return;

    // Com poupança de dados ativa não se descarrega vídeo: fica o poster,
    // que o CSS anima com Ken Burns.
    var conn = navigator.connection;
    if (conn && conn.saveData && video.poster) {
      var still = document.createElement("img");
      still.src = video.poster;
      still.alt = "";
      video.replaceWith(still);
      var t = $("[data-sound-toggle]");
      if (t) t.hidden = true;
      return;
    }

    var toggle = $("[data-sound-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function () {
        video.muted = !video.muted;
        toggle.setAttribute("aria-pressed", String(!video.muted));
        toggle.setAttribute("aria-label", video.muted ? "Ativar som do vídeo" : "Desativar som do vídeo");
        $$("[data-icon-on], [data-icon-off]", toggle).forEach(function (i) {
          i.hidden = !i.hidden;
        });
      });
    }

    // Poupa bateria: pausa quando o hero sai do ecrã
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { video.play().catch(function () {}); }
          else { video.pause(); }
        });
      }, { threshold: 0.05 }).observe(video);
    }
  }

  /* ------------------------------------------------------------------
     10. Formulário de pré-inscrição
     ------------------------------------------------------------------ */
  function initForm() {
    var form = $("[data-form]");
    if (!form) return;

    var success = $("[data-form-success]");
    var submit = $("[data-form-submit]", form);

    // Limites da data de nascimento relativos ao ano corrente, para não
    // ficarem presos à época em que o formulário foi escrito. Os atributos
    // no HTML são a reserva para quem não tem JS.
    var nascimento = $("[name='nascimento']", form);
    if (nascimento) {
      var ano = new Date().getFullYear();
      nascimento.min = (ano - 21) + "-01-01";
      nascimento.max = (ano - 3) + "-12-31";
    }

    function fieldOf(input) { return input.closest(".field, .consent-field"); }

    function messageFor(input) {
      if (input.validity.valueMissing) {
        return input.type === "checkbox" ? "É necessário aceitar para continuar." : "Este campo é obrigatório.";
      }
      if (input.validity.typeMismatch && input.type === "email") return "Introduza um email válido.";
      if (input.validity.patternMismatch && input.name === "telefone") return "Introduza um número de telemóvel válido (9 dígitos).";
      if (input.validity.rangeUnderflow || input.validity.rangeOverflow) return "Verifique a data introduzida.";
      return "Verifique este campo.";
    }

    function validate(input) {
      var wrap = fieldOf(input);
      if (!wrap) return input.checkValidity();
      var ok = input.checkValidity();
      wrap.classList.toggle("has-error", !ok);
      var msg = $(".error-msg", wrap);
      if (msg) msg.textContent = ok ? "" : messageFor(input);
      input.setAttribute("aria-invalid", String(!ok));
      return ok;
    }

    $$("input, select, textarea", form).forEach(function (input) {
      input.addEventListener("blur", function () {
        if (input.value !== "" || input.required) validate(input);
      });
      input.addEventListener("input", function () {
        var wrap = fieldOf(input);
        if (wrap && wrap.classList.contains("has-error")) validate(input);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      // Honeypot: se estiver preenchido, é um bot — fingimos sucesso.
      var hp = $(".hp input", form);
      if (hp && hp.value) { showSuccess(); return; }

      var fields = $$("input, select, textarea", form).filter(function (i) {
        return !i.closest(".hp");
      });
      var firstBad = null;
      fields.forEach(function (input) {
        if (!validate(input) && !firstBad) firstBad = input;
      });

      if (firstBad) {
        firstBad.focus();
        firstBad.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        return;
      }

      send();
    });

    // Resume de onde veio a visita numa palavra. A campanha (utm_source ou
    // ?via=) manda sobre o referenciador, porque é a que o clube controla:
    // é assim que se mede um cartaz ou uma publicação em concreto.
    function proveniencia() {
      try {
        var q = new URLSearchParams(location.search);
        var campanha = q.get("utm_source") || q.get("via");
        if (campanha) return campanha.slice(0, 40);

        var ref = document.referrer;
        if (!ref) return "direta";

        var host = new URL(ref).hostname.replace(/^www\./, "");
        if (host === location.hostname.replace(/^www\./, "")) return "";
        return host.slice(0, 60);
      } catch (e) {
        return "";
      }
    }

    function send() {
      submit.setAttribute("aria-busy", "true");
      var original = submit.innerHTML;
      submit.innerHTML = "A enviar…";

      var endpoint = form.getAttribute("data-endpoint");
      var data = new FormData(form);

      // Origem da pré-inscrição, para se saber o que traz famílias ao site.
      // Nada disto identifica ninguém: é a página onde o formulário foi
      // preenchido e de onde veio a visita (Instagram, Google, cartaz com
      // ligação própria). Sem cookies e sem seguir ninguém entre visitas.
      data.append("pagina", location.pathname);
      data.append("proveniencia", proveniencia());

      // Sem serviço de receção configurado: entregamos por email em vez de
      // fingir que enviámos. Abre o cliente de email do visitante já preenchido,
      // para que a pré-inscrição chegue mesmo ao clube e nada se perca.
      if (!endpoint || endpoint.indexOf("SUBSTITUIR") !== -1) {
        var rotulos = {
          atleta: "Atleta",
          nascimento: "Data de nascimento",
          encarregado: "Encarregado de educação",
          telefone: "Telemóvel",
          email: "Email",
          inicio: "Prefere começar",
          experiencia: "Experiência anterior",
          mensagem: "Mensagem"
        };
        var linhas = [];
        Object.keys(rotulos).forEach(function (campo) {
          var valor = data.get(campo);
          if (valor) linhas.push(rotulos[campo] + ": " + valor);
        });

        var assunto = "Pré-inscrição - " + (data.get("atleta") || "novo atleta");
        var corpo = "Pré-inscrição enviada pelo site.\n\n" + linhas.join("\n") + "\n";

        window.location.href = "mailto:cpaccpatinagem@gmail.com"
          + "?subject=" + encodeURIComponent(assunto)
          + "&body=" + encodeURIComponent(corpo);

        submit.removeAttribute("aria-busy");
        submit.innerHTML = original;
        showSuccess();
        return;
      }

      // Enviado como URL-encoded: é o formato que o Google Apps Script lê
      // diretamente em e.parameter, e evita o pedido preflight de CORS.
      var corpo = new URLSearchParams();
      data.forEach(function (valor, chave) { corpo.append(chave, valor); });

      fetch(endpoint, { method: "POST", body: corpo })
        .then(function (r) {
          // O Google Apps Script executa o doPost e depois redireciona para um
          // URL googleusercontent.com/macros/echo para devolver a resposta. Esse
          // redirecionamento devolve 404 a pedidos de outros sítios, mesmo quando
          // a inscrição foi gravada — confirmámos nos registos de execução.
          //
          // Por isso não podemos exigir r.ok: mostraríamos erro em inscrições
          // bem-sucedidas, e o pai voltaria a submeter. O redirecionamento é o
          // sinal de que o script correu; um endpoint errado devolve 404 sem
          // redirecionar, e uma falha de rede rejeita a promessa.
          if (!r.ok && !r.redirected) throw new Error("HTTP " + r.status);
          showSuccess();
        })
        .catch(function (err) {
          console.error(err);
          var box = $("[data-form-error]", form);
          if (box) {
            box.hidden = false;
            box.textContent = "Não foi possível enviar a pré-inscrição. Tente novamente, "
              + "ou telefone para 926 716 672 - assim não perde a vaga.";
          }
        })
        .finally(function () {
          submit.removeAttribute("aria-busy");
          submit.innerHTML = original;
        });
    }

    function showSuccess() {
      if (!success) return;
      form.hidden = true;
      success.classList.add("is-shown");
      success.setAttribute("tabindex", "-1");
      success.focus();
      success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }
  }

  /* ------------------------------------------------------------------
     11. Ano corrente no rodapé
     ------------------------------------------------------------------ */
  function initYear() {
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------------
     12. Evolução na Taça de Portugal
     Para juntar uma época: mais uma entrada em EPOCAS, com o top 10 por
     ordem. A posição do CPACC é a do quadro geral, não a do top 10.
     ------------------------------------------------------------------ */
  function initEvolucao() {
    var raiz = $("[data-evo]");
    if (!raiz) return;

    var EPOCAS = [
      { ano: 2023, clubes: 102, pos: 32, pts: 166.63, top: [["APPRII", 404.16], ["SCSC", 345.69], ["CRLPS", 265.33], ["GDRL", 254.41], ["GNA", 251.72], ["ADP", 247.52], ["CPAre", 222.59], ["JP", 215.37], ["NCRV", 212.38], ["APO", 210.26]] },
      { ano: 2024, clubes: 114, pos: 34, pts: 195.31, top: [["APPRII", 447.57], ["SRVS", 438.12], ["SCSC", 368.12], ["ACPS", 346.01], ["GNA", 320.34], ["GDRL", 300.68], ["FCA", 298.85], ["GDRC", 279.98], ["ACDG", 254.18], ["RM", 252.37]] },
      { ano: 2025, clubes: 69,  pos: 21, pts: 194.74, top: [["APPRII", 420.13], ["ACPS", 347.14], ["JP", 293.47], ["IDV", 289.82], ["HCB", 284.19], ["ACDG", 281.93], ["RHCL", 279.58], ["NCRV", 266.99], ["GRVM", 256.81], ["GDCF", 248.23]] },
      { ano: 2026, clubes: 82,  pos: 11, pts: 242.03, top: [["APPRII", 443.01], ["SRVS", 397.16], ["CRPR", 366.95], ["IDV", 289.81], ["CPAre", 268.15], ["JP", 267.14], ["GRVM", 260.57], ["CFS", 255.20], ["SCT", 245.86], ["ADP", 243.40]] }
    ];

    // Tempo que cada época fica no ecrã. São onze barras a mudar de valor ao
    // mesmo tempo: abaixo disto não há tempo para ler nenhuma.
    var PASSO = 5200;

    var anos = $(".evo__anos", raiz);
    var linhas = $("[data-evo-linhas]", raiz);
    var quadro = $(".evo__quadro", raiz);
    var grafico = $("[data-evo-grafico]", raiz);
    var svg = $("[data-evo-svg]", raiz);
    var play = $("[data-evo-play]", raiz);
    var atual = -1;
    var timer = null;

    function num(v) { return v.toFixed(2).replace(".", ","); }
    function percentil(e) { return (e.pos / e.clubes) * 100; }

    // Posições da época anterior, para as setas. Só se conhece o lugar de
    // quem esteve no top 10 (e o nosso); os restantes entram como "novo".
    function anteriores(i) {
      if (i === 0) return null;
      var mapa = {};
      EPOCAS[i - 1].top.forEach(function (c, k) { mapa[c[0]] = k + 1; });
      mapa.CPACC = EPOCAS[i - 1].pos;
      return mapa;
    }

    function variacao(mapa, nome, pos) {
      if (!mapa) return "";
      if (!(nome in mapa)) return '<span class="evo__var evo__var--novo" role="img" aria-label="novo no top 10">novo</span>';
      var d = mapa[nome] - pos;
      if (d > 0) return '<span class="evo__var evo__var--sobe" role="img" aria-label="sobe ' + d + ' lugares">▲ ' + d + "</span>";
      if (d < 0) return '<span class="evo__var evo__var--desce" role="img" aria-label="desce ' + (-d) + ' lugares">▼ ' + (-d) + "</span>";
      return '<span class="evo__var evo__var--igual" role="img" aria-label="mantém o lugar">=</span>';
    }

    function delta(sel, texto, estado) {
      var el = $(sel, raiz);
      if (!el) return;
      el.textContent = texto;
      el.className = "evo__delta evo__delta--" + estado;
    }

    // Cada clube é um elemento só, reutilizado de época para época: quando
    // muda de lugar, desliza até lá. Quem entra chega por baixo, quem sai
    // desaparece a descer.
    var elementos = {};
    var separador = null;

    function alturaLinha() {
      var v = parseFloat(getComputedStyle(quadro).getPropertyValue("--evo-h"));
      return v || 34;
    }
    function deslocamento(slot, h) {
      return slot < 10 ? slot * h : 10 * h + 18;
    }
    function criarLinha(nome) {
      var l = document.createElement("div");
      l.className = "evo__linha";
      l.innerHTML = '<span class="evo__pos"></span><span class="evo__v"></span>'
        + '<span class="evo__clube">' + nome + "</span>"
        + '<span class="evo__pista"><span class="evo__barra"></span>'
        + '<span class="evo__valor"></span></span>';
      return l;
    }
    function montar() {
      linhas.innerHTML = "";
      elementos = {};
      separador = document.createElement("div");
      separador.className = "evo__linha evo__linha--vazio";
      separador.setAttribute("aria-hidden", "true");
      separador.innerHTML = '<span></span><span class="evo__reticencias">••••</span>';
      linhas.appendChild(separador);
    }

    function desenharLinhas(e, ant) {
      var h = alturaLinha();
      var maximo = e.top[0][1];
      var presentes = {};

      e.top.forEach(function (c, k) {
        presentes[c[0]] = { lugar: k + 1, pts: c[1], slot: k, nos: false };
      });
      // Enquanto o clube estiver fora do top 10, vai numa linha à parte, por
      // baixo das reticências. Se um dia entrar, aparece no lugar que é dele.
      if (e.pos > 10) presentes.CPACC = { lugar: e.pos, pts: e.pts, slot: 10, nos: true };

      linhas.style.height = (10 * h + 18 + h) + "px";
      separador.style.transform = "translateY(" + (10 * h) + "px)";

      Object.keys(presentes).forEach(function (nome) {
        var d = presentes[nome];
        var l = elementos[nome];
        if (!l) {
          l = criarLinha(nome);
          l.style.opacity = "0";
          l.style.transform = "translateY(" + (deslocamento(d.slot, h) + h) + "px)";
          linhas.appendChild(l);
          elementos[nome] = l;
          void l.offsetWidth;   // força o estado inicial antes de animar
        }
        l.classList.toggle("evo__linha--nos", d.nos || nome === "CPACC");
        l.setAttribute("data-slot", d.slot);
        $(".evo__pos", l).textContent = d.slot < 10 ? (d.lugar < 10 ? "0" : "") + d.lugar : String(d.lugar);
        $(".evo__v", l).innerHTML = variacao(ant, nome, d.lugar);
        $(".evo__valor", l).textContent = num(d.pts);
        $(".evo__barra", l).style.width = (d.pts / maximo * 100) + "%";
        l.style.opacity = "1";
        l.style.transform = "translateY(" + deslocamento(d.slot, h) + "px)";
      });

      Object.keys(elementos).forEach(function (nome) {
        if (presentes[nome]) return;
        var l = elementos[nome];
        delete elementos[nome];
        var slot = parseInt(l.getAttribute("data-slot"), 10) || 0;
        l.style.opacity = "0";
        l.style.transform = "translateY(" + (deslocamento(slot, h) + h * 0.8) + "px)";
        window.setTimeout(function () {
          if (l.parentNode) l.parentNode.removeChild(l);
        }, 950);
      });
    }

    function mostrar(i) {
      atual = i;
      var e = EPOCAS[i];
      var ant = anteriores(i);
      var antE = i > 0 ? EPOCAS[i - 1] : null;

      $$(".evo__ano", raiz).forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === i));
        b.tabIndex = j === i ? 0 : -1;
      });

      desenharLinhas(e, ant);

      $("[data-evo-pos]", raiz).innerHTML = e.pos + "<small>.º</small>";
      $("[data-evo-pts]", raiz).textContent = num(e.pts);
      $("[data-evo-clubes]", raiz).textContent = String(e.clubes);
      $("[data-evo-pct]", raiz).innerHTML = "Top " + Math.round(percentil(e)) + "<small>%</small>";

      if (!antE) {
        ["[data-evo-dpos]", "[data-evo-dpts]", "[data-evo-dclubes]", "[data-evo-dpct]"].forEach(function (s) {
          delta(s, "ponto de partida", "igual");
        });
      } else {
        var dp = antE.pos - e.pos;
        delta("[data-evo-dpos]",
          dp > 0 ? "▲ " + dp + " lugares" : dp < 0 ? "▼ " + (-dp) + " lugares" : "sem alteração",
          dp > 0 ? "sobe" : dp < 0 ? "desce" : "igual");

        var dpt = e.pts - antE.pts;
        delta("[data-evo-dpts]", (dpt >= 0 ? "+" : "−") + num(Math.abs(dpt)) + " pontos",
          dpt > 0.5 ? "sobe" : dpt < -0.5 ? "desce" : "igual");

        var dc = e.clubes - antE.clubes;
        delta("[data-evo-dclubes]", (dc >= 0 ? "+" : "−") + Math.abs(dc) + " clubes", "igual");

        var dq = percentil(antE) - percentil(e);
        delta("[data-evo-dpct]",
          (dq >= 0 ? "▲ " : "▼ ") + Math.abs(dq).toFixed(1).replace(".", ",") + " p.p.",
          dq > 0.2 ? "sobe" : dq < -0.2 ? "desce" : "igual");
      }

      $("[data-evo-nota]", raiz).innerHTML = "<b>" + e.pos + ".º lugar em " + e.clubes
        + " clubes</b> - à frente de " + (e.clubes - e.pos)
        + ", a " + num(e.top[9][1] - e.pts) + " pontos do top 10.";

      marcador(i);
    }

    /* --- gráfico da trajetória --- */
    var L = 48, R = 24, T = 20, B = 40, W = 620, H = 250;
    var iw = W - L - R, ih = H - T - B;
    // Margem interior para a primeira e a última época não ficarem em cima
    // dos rótulos do eixo nem da borda.
    function px(i) { return L + 30 + (iw - 60) * (i / (EPOCAS.length - 1)); }
    // A linha das posições vive na metade de cima e as barras na de baixo:
    // sobrepostas, os rótulos de uma série caíam em cima dos da outra.
    var FAIXA = 0.46, BARRAS = 0.42;
    function py(p) { return T + ih * FAIXA * ((p - 5) / 35); }   // eixo invertido: melhor em cima
    function altura(pts) { return ih * BARRAS * (pts / 285); }
    function no(nome, attrs) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", nome);
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    }
    function texto(x, y, t, cor, tam, peso, familia) {
      var el = no("text", { x: x, y: y, "text-anchor": "middle", fill: cor, "font-size": tam,
        "font-weight": peso || 400, "font-family": familia || "Inter, sans-serif" });
      el.textContent = t;
      return el;
    }
    function desenhar() {
      if (!svg) return;
      svg.textContent = "";
      var g = no("linearGradient", { id: "evo-ouro", x1: "0", y1: "0", x2: "1", y2: "1" });
      g.appendChild(no("stop", { offset: "0%", "stop-color": "#E3C567" }));
      g.appendChild(no("stop", { offset: "55%", "stop-color": "#C9A227" }));
      g.appendChild(no("stop", { offset: "100%", "stop-color": "#8F6F15" }));
      var defs = no("defs", {});
      defs.appendChild(g);
      svg.appendChild(defs);

      [10, 20, 30, 40].forEach(function (p) {
        svg.appendChild(no("line", { x1: L, x2: W - R, y1: py(p), y2: py(p),
          stroke: "rgba(244,242,236,.10)", "stroke-width": 1 }));
        var t = texto(L - 12, py(p) + 4, p + ".º", "rgba(244,242,236,.52)", 11);
        t.setAttribute("text-anchor", "end");
        svg.appendChild(t);
      });

      EPOCAS.forEach(function (e, i) {
        var h = altura(e.pts);
        svg.appendChild(no("rect", { x: px(i) - 17, y: T + ih - h, width: 34, height: h,
          rx: 2, fill: "#1B3A66", opacity: 0.75 }));
        svg.appendChild(texto(px(i), T + ih - h - 7, num(e.pts), "rgba(244,242,236,.52)", 11));
      });

      svg.appendChild(no("polyline", {
        points: EPOCAS.map(function (e, i) { return px(i) + "," + py(e.pos); }).join(" "),
        fill: "none", stroke: "url(#evo-ouro)", "stroke-width": 3,
        "stroke-linecap": "round", "stroke-linejoin": "round"
      }));

      EPOCAS.forEach(function (e, i) {
        var ultimo = i === EPOCAS.length - 1;
        svg.appendChild(no("circle", { cx: px(i), cy: py(e.pos), r: ultimo ? 8 : 5.5,
          fill: ultimo ? "#E3C567" : "#0A1428", stroke: "#C9A227", "stroke-width": 3 }));
        svg.appendChild(texto(px(i), py(e.pos) - 17, e.pos + ".º", "#E3C567", 13, 700, "Manrope, sans-serif"));
        svg.appendChild(texto(px(i), H - 12, String(e.ano), "rgba(244,242,236,.70)", 12, 500, "Manrope, sans-serif"));
      });

      svg.appendChild(no("circle", { "data-evo-marcador": "", cx: px(0), cy: py(EPOCAS[0].pos),
        r: 14, fill: "none", stroke: "#E3C567", "stroke-width": 1.5, opacity: 0.55 }));
      grafico.hidden = false;
    }
    function marcador(i) {
      var m = svg && $("[data-evo-marcador]", svg);
      if (!m) return;
      m.setAttribute("cx", px(i));
      m.setAttribute("cy", py(EPOCAS[i].pos));
    }

    /* --- passagem automática --- */
    function arrancar() {
      if (timer || reduceMotion) return;
      play.textContent = "Pausar";
      timer = setInterval(function () { mostrar((atual + 1) % EPOCAS.length); }, PASSO);
    }
    function parar() {
      if (timer) clearInterval(timer);
      timer = null;
      play.textContent = "Reproduzir";
    }

    EPOCAS.forEach(function (e, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "evo__ano";
      b.setAttribute("role", "tab");
      b.textContent = String(e.ano);
      b.addEventListener("click", function () { parar(); mostrar(i); });
      anos.appendChild(b);
    });

    play.hidden = reduceMotion;
    play.addEventListener("click", function () { timer ? parar() : arrancar(); });

    montar();
    desenhar();
    raiz.classList.add("is-live");
    mostrar(EPOCAS.length - 1);

    // Só roda enquanto estiver à vista: a passagem serve-se a quem a vê.
    if (!reduceMotion && "IntersectionObserver" in window) {
      var visto = false;
      new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) {
          if (en.isIntersecting) {
            if (!visto) { visto = true; mostrar(0); }
            arrancar();
          } else {
            parar();
          }
        });
      }, { threshold: 0.25 }).observe(raiz);
    }
  }

  /* ------------------------------------------------------------------
     Utilitário: um só listener de scroll, sincronizado com o rAF
     ------------------------------------------------------------------ */
  var scrollHandlers = [];
  var ticking = false;
  function onScroll(fn) {
    scrollHandlers.push(fn);
    fn(window.scrollY);
  }
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      scrollHandlers.forEach(function (fn) { fn(y); });
      ticking = false;
    });
  }, { passive: true });

  /* ------------------------------------------------------------------
     Arranque
     ------------------------------------------------------------------ */
  function init() {
    initHeader();
    initCtaRapido();
    initCortina();
    initMenu();
    initReveal();
    initCounters();
    initHeroParallax();
    initCardGlow();
    initFaq();
    initPathLine();
    initShine();
    initProgress();
    initHeroVideo();
    initForm();
    initYear();
    initEvolucao();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
