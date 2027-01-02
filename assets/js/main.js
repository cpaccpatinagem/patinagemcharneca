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
  // Avisos com prazo: data-ate="2027-01-04" mostra-se até ao fim desse dia.
  function initAvisos() {
    $$("[data-ate]").forEach(function (el) {
      var fim = new Date(el.getAttribute("data-ate") + "T23:59:59");
      if (new Date() > fim) el.parentNode.removeChild(el);
    });
  }

  function initYear() {
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------------
     12. Evolução na Taça de Portugal
     Só o percurso do clube. Para juntar uma época, acrescenta-se uma
     entrada em EPOCAS: a tabela, os indicadores e o gráfico seguem.
     ------------------------------------------------------------------ */
  function initEvolucao() {
    var raiz = $("[data-evo]");
    if (!raiz) return;

    var EPOCAS = [
      { ano: 2024, clubes: 114, pos: 34, pts: 195.31, decimo: 252.37 },
      { ano: 2025, clubes: 69,  pos: 21, pts: 194.74, decimo: 248.23 },
      { ano: 2026, clubes: 82,  pos: 11, pts: 242.03, decimo: 243.40 }
    ];

    // Tempo que cada época fica no ecrã, com os indicadores todos a mudar.
    var PASSO = 5200;

    var anos = $(".evo__anos", raiz);
    var linhas = $("[data-evo-linhas]", raiz);
    var grafico = $("[data-evo-grafico]", raiz);
    var svg = $("[data-evo-svg]", raiz);
    var play = $("[data-evo-play]", raiz);
    var atual = -1;
    var timer = null;
    var maximo = EPOCAS.reduce(function (m, e) { return Math.max(m, e.pts); }, 0);

    function num(v) { return v.toFixed(2).replace(".", ","); }
    function percentil(e) { return (e.pos / e.clubes) * 100; }

    function variacao(i) {
      if (i === 0) return '<span class="evo__var evo__var--partida">partida</span>';
      var d = EPOCAS[i - 1].pos - EPOCAS[i].pos;
      if (d > 0) return '<span class="evo__var evo__var--sobe" role="img" aria-label="sobe ' + d + ' lugares">▲ ' + d + "</span>";
      if (d < 0) return '<span class="evo__var evo__var--desce" role="img" aria-label="desce ' + (-d) + ' lugares">▼ ' + (-d) + "</span>";
      return '<span class="evo__var evo__var--partida">sem alteração</span>';
    }

    function delta(sel, texto, estado) {
      var el = $(sel, raiz);
      if (!el) return;
      el.textContent = texto;
      el.className = "evo__delta evo__delta--" + estado;
    }

    // A tabela tem uma linha por época e está toda à vista: o seletor só
    // destaca uma delas e manda os indicadores. As barras partem do zero
    // para a subida da pontuação se ver a entrar.
    var linhasEl = [];
    function montar() {
      linhas.innerHTML = "";
      linhasEl = [];
      EPOCAS.forEach(function (e, i) {
        var l = document.createElement("div");
        l.className = "evo__linha";
        l.innerHTML = '<span class="evo__ep">' + e.ano + "</span>"
          + '<span class="evo__lug">' + e.pos + ".º</span>"
          + variacao(i)
          + '<span class="evo__pista"><span class="evo__barra"></span>'
          + '<span class="evo__valor">' + num(e.pts) + "</span></span>";
        linhasEl.push(l);
      });
      // A época mais recente fica em cima: lê-se primeiro o lugar de agora
      // e desce-se até ao ponto de partida.
      for (var k = linhasEl.length - 1; k >= 0; k--) linhas.appendChild(linhasEl[k]);
      // largura só depois de pintar, para a transição ter de onde partir
      requestAnimationFrame(function () {
        EPOCAS.forEach(function (e, i) {
          $(".evo__barra", linhasEl[i]).style.width = (e.pts / maximo * 100) + "%";
        });
      });
    }

    function mostrar(i) {
      atual = i;
      var e = EPOCAS[i];
      var ant = i > 0 ? EPOCAS[i - 1] : null;

      $$(".evo__ano", raiz).forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === i));
        b.tabIndex = j === i ? 0 : -1;
      });
      linhasEl.forEach(function (l, j) { l.classList.toggle("evo__linha--agora", j === i); });

      $("[data-evo-pos]", raiz).innerHTML = e.pos + "<small>.º</small>";
      $("[data-evo-pts]", raiz).textContent = num(e.pts);
      $("[data-evo-clubes]", raiz).textContent = String(e.clubes);
      $("[data-evo-pct]", raiz).innerHTML = "Top " + Math.round(percentil(e)) + "<small>%</small>";

      if (!ant) {
        ["[data-evo-dpos]", "[data-evo-dpts]", "[data-evo-dclubes]", "[data-evo-dpct]"].forEach(function (s) {
          delta(s, "ponto de partida", "igual");
        });
      } else {
        var dp = ant.pos - e.pos;
        delta("[data-evo-dpos]",
          dp > 0 ? "▲ " + dp + " lugares" : dp < 0 ? "▼ " + (-dp) + " lugares" : "sem alteração",
          dp > 0 ? "sobe" : dp < 0 ? "desce" : "igual");

        var dpt = e.pts - ant.pts;
        delta("[data-evo-dpts]", (dpt >= 0 ? "+" : "−") + num(Math.abs(dpt)) + " pontos",
          dpt > 0.5 ? "sobe" : dpt < -0.5 ? "desce" : "igual");

        var dc = e.clubes - ant.clubes;
        delta("[data-evo-dclubes]", (dc >= 0 ? "+" : "−") + Math.abs(dc) + " clubes", "igual");

        var dq = percentil(ant) - percentil(e);
        delta("[data-evo-dpct]",
          (dq >= 0 ? "▲ " : "▼ ") + Math.abs(dq).toFixed(1).replace(".", ",") + " p.p.",
          dq > 0.2 ? "sobe" : dq < -0.2 ? "desce" : "igual");
      }

      $("[data-evo-nota]", raiz).innerHTML = "<b>" + e.pos + ".º lugar em " + e.clubes
        + " clubes</b> - à frente de " + (e.clubes - e.pos)
        + ", a " + num(e.decimo - e.pts) + " pontos do top 10.";

      marcador(i);
    }

    /* --- gráfico da trajetória --- */
    var L = 48, R = 24, T = 20, B = 40, W = 620, H = 250;
    var iw = W - L - R, ih = H - T - B;
    // A linha das posições vive na metade de cima e as barras na de baixo:
    // sobrepostas, os rótulos de uma série caíam em cima dos da outra.
    var FAIXA = 0.46, BARRAS = 0.42;
    // Margem interior para a primeira e a última época não ficarem em cima
    // dos rótulos do eixo nem da borda.
    function px(i) { return L + 30 + (iw - 60) * (i / (EPOCAS.length - 1)); }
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
     13. Céu de pó dourado
     Pontos a cair devagar e a cintilar atrás de cada secção, no mesmo tom
     dourado do resto da página. Decorativo: não arranca com
     prefers-reduced-motion. Um só ciclo de animação serve todas as
     secções, e só pinta as que estão à vista.
     ------------------------------------------------------------------ */
  function initCeu() {
    if (reduceMotion) return;
    var alvos = $$(".section");
    if (!alvos.length) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var ceus = [];
    var raf = null, t = 0, anterior = 0;

    function semear(c) {
      var n = Math.min(170, Math.round((c.l * c.a) / 6400));
      c.pontos = [];
      for (var i = 0; i < n; i++) {
        c.pontos.push({
          x: Math.random() * c.l,
          y: Math.random() * c.a,
          r: 0.5 + Math.random() * 1.5,
          vy: 4 + Math.random() * 14,          // px por segundo
          deriva: (Math.random() - 0.5) * 6,   // oscilação lateral
          fase: Math.random() * Math.PI * 2,
          ritmo: 0.6 + Math.random() * 1.8,    // velocidade do cintilar
          base: 0.22 + Math.random() * 0.5
        });
      }
    }

    function medir(c) {
      var r = c.el.getBoundingClientRect();
      c.l = r.width; c.a = r.height;
      if (!c.l || !c.a) return;
      c.el.width = Math.round(c.l * dpr);
      c.el.height = Math.round(c.a * dpr);
      c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      semear(c);
    }

    function pintarUm(c, dt) {
      var ctx = c.ctx;
      ctx.clearRect(0, 0, c.l, c.a);
      for (var i = 0; i < c.pontos.length; i++) {
        var p = c.pontos[i];
        p.y += p.vy * dt;
        if (p.y - p.r > c.a) { p.y = -p.r; p.x = Math.random() * c.l; }
        var x = p.x + Math.sin(t * 0.5 + p.fase) * p.deriva;
        var o = p.base * (0.45 + 0.55 * Math.sin(t * p.ritmo + p.fase));
        if (o <= 0.01) continue;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(227, 197, 103, " + o.toFixed(3) + ")";
        ctx.fill();
        // Halo só nos maiores, para o brilho não custar a cada ponto.
        if (p.r > 1.4) {
          ctx.beginPath();
          ctx.arc(x, p.y, p.r * 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(201, 162, 39, " + (o * 0.12).toFixed(3) + ")";
          ctx.fill();
        }
      }
    }

    function pintar(agora) {
      var dt = anterior ? Math.min((agora - anterior) / 1000, 0.05) : 0.016;
      anterior = agora;
      t += dt;
      var vivos = 0;
      for (var i = 0; i < ceus.length; i++) {
        if (!ceus[i].visivel || !ceus[i].l) continue;
        vivos++;
        pintarUm(ceus[i], dt);
      }
      if (!vivos) { raf = null; return; }
      raf = requestAnimationFrame(pintar);
    }

    function arrancar() {
      if (raf || document.hidden) return;
      anterior = 0;
      raf = requestAnimationFrame(pintar);
    }
    function parar() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    alvos.forEach(function (secao) {
      var el = document.createElement("canvas");
      el.className = "ceu";
      el.setAttribute("aria-hidden", "true");
      var ctx = el.getContext && el.getContext("2d");
      if (!ctx) return;
      secao.classList.add("tem-ceu");
      secao.insertBefore(el, secao.firstChild);
      var c = { el: el, ctx: ctx, secao: secao, l: 0, a: 0, pontos: [], visivel: false };
      medir(c);
      el.classList.add("is-live");
      ceus.push(c);
    });
    if (!ceus.length) return;

    var redim = null;
    window.addEventListener("resize", function () {
      clearTimeout(redim);
      redim = setTimeout(function () { ceus.forEach(medir); }, 200);
    }, { passive: true });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { parar(); } else { arrancar(); }
    });

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) {
          for (var i = 0; i < ceus.length; i++) {
            if (ceus[i].secao === en.target) { ceus[i].visivel = en.isIntersecting; break; }
          }
        });
        arrancar();
      }, { threshold: 0 });
      ceus.forEach(function (c) { obs.observe(c.secao); });
    } else {
      ceus.forEach(function (c) { c.visivel = true; });
      arrancar();
    }
  }


  /* ------------------------------------------------------------------
     Neve de Natal
     Camada fixa sobre a página toda, só dentro da quadra. Um canvas, uma
     volta por frame, nada a ouvir o scroll: a neve não depende da posição
     da página, por isso cai na mesma enquanto se lê.
     ------------------------------------------------------------------ */
  function initNeve() {
    // A janela da quadra: dezembro inteiro e os primeiros dias de janeiro,
    // até ao dia de Reis. Fora disto a neve não existe - é o que evita
    // acordar em março com flocos no site.
    var hoje = new Date();
    var mes = hoje.getMonth() + 1, dia = hoje.getDate();
    var naQuadra = (mes === 12) || (mes === 1 && dia <= 6);
    if (!naQuadra) return;

    if (reduceMotion) return;

    var el = document.createElement("canvas");
    el.className = "neve";
    el.setAttribute("aria-hidden", "true");
    var ctx = el.getContext && el.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var l = 0, a = 0, flocos = [], raf = null, anterior = 0, t = 0;

    function semear() {
      // Um floco por cada 13 000 px² de ecrã, com tecto. Num portátil dá
      // cerca de 70; num telemóvel, perto de 25, que é o que se quer: no
      // ecrã pequeno a mesma quantidade lê-se como uma tempestade.
      var n = Math.max(14, Math.min(90, Math.round((l * a) / 13000)));
      flocos = [];
      for (var i = 0; i < n; i++) {
        flocos.push(novo(Math.random() * a));
      }
    }

    function novo(y) {
      // A profundidade comanda tudo: um floco mais próximo é maior, cai mais
      // depressa e vê-se melhor. É o que dá o volume à queda.
      var p = Math.random();
      return {
        x: Math.random() * l,
        y: y,
        r: 0.8 + p * 1.9,
        vy: 16 + p * 32,                     // px por segundo
        deriva: 8 + Math.random() * 22,      // amplitude do baloiço lateral
        fase: Math.random() * Math.PI * 2,
        ritmo: 0.25 + Math.random() * 0.5,   // velocidade do baloiço
        opacidade: 0.3 + p * 0.45
      };
    }

    function medir() {
      l = window.innerWidth;
      a = window.innerHeight;
      el.width = Math.round(l * dpr);
      el.height = Math.round(a * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      semear();
    }

    function pintar(agora) {
      var dt = anterior ? Math.min((agora - anterior) / 1000, 0.05) : 0.016;
      anterior = agora;
      t += dt;

      // Vento comum a todos, muito lento. Sem ele a queda fica simétrica e
      // o olho dá por isso ao fim de poucos segundos.
      var vento = Math.sin(t * 0.18) * 12 + Math.sin(t * 0.07) * 8;

      ctx.clearRect(0, 0, l, a);
      for (var i = 0; i < flocos.length; i++) {
        var f = flocos[i];
        f.y += f.vy * dt;
        f.x += vento * dt * (f.r / 2.2);
        if (f.y - f.r > a) { flocos[i] = novo(-4 - Math.random() * 40); continue; }
        if (f.x < -40) { f.x = l + 20; } else if (f.x > l + 40) { f.x = -20; }

        var x = f.x + Math.sin(t * f.ritmo + f.fase) * f.deriva;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, " + f.opacidade.toFixed(3) + ")";
        ctx.fill();
        // Halo só nos da frente, para o floco não ficar um disco recortado.
        if (f.r > 2) {
          ctx.beginPath();
          ctx.arc(x, f.y, f.r * 2.6, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, " + (f.opacidade * 0.1).toFixed(3) + ")";
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(pintar);
    }

    function arrancar() {
      if (raf || document.hidden) return;
      anterior = 0;
      raf = requestAnimationFrame(pintar);
    }
    function parar() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    document.body.appendChild(el);
    medir();
    arrancar();
    // Entra a desvanecer, senão aparece uma queda já a meio.
    requestAnimationFrame(function () { el.classList.add("is-live"); });

    var redim = null;
    window.addEventListener("resize", function () {
      clearTimeout(redim);
      redim = setTimeout(medir, 200);
    }, { passive: true });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { parar(); } else { arrancar(); }
    });
  }

  /* ------------------------------------------------------------------
     Chegar de outra página a uma secção (/competicao#taca-de-portugal)
     O deslizar suave perde-se enquanto a página monta e ficava-se no topo.
     Aqui salta-se direto à secção, e só se ninguém tiver descido entretanto.
     ------------------------------------------------------------------ */
  function initAncora() {
    if (location.hash.length < 2) return;
    var alvo = document.getElementById(location.hash.slice(1));
    if (!alvo) return;
    function saltar() {
      if (window.scrollY < 5) alvo.scrollIntoView({ behavior: "instant", block: "start" });
    }
    if (document.readyState === "complete") saltar();
    else window.addEventListener("load", saltar, { once: true });
  }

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
    initAvisos();
    initEvolucao();
    initCeu();
    initNeve();
    initAncora();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
