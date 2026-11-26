(function () {
  "use strict";

  const $  = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    remove(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((res, rej) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy");
        document.body.removeChild(ta); res();
      } catch (e) { rej(e); }
    });
  }

  /* ============ Particles ============ */
  const particles = $("#particles");
  if (particles) {
    const colors = ["var(--acid)", "var(--purple)", "var(--orange)", "var(--pink)"];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDuration = (14 + Math.random() * 22) + "s";
      p.style.animationDelay = (-Math.random() * 30) + "s";
      p.style.background = colors[i % colors.length];
      p.style.opacity = (.2 + Math.random() * .5).toFixed(2);
      particles.appendChild(p);
    }
  }

  /* ============ Toast ============ */
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  /* ============ Nav ============ */
  const menuBtn = $("#menuBtn"), navLinks = $("#navLinks"),
        progressLine = $("#progressLine"), toTop = $("#toTop");
  function closeMenu() {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }
  $$(".nav-links a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  const sections = $$("main section[id]");
  const navMap = new Map($$(".nav-links a").map((a) => {
    const href = a.getAttribute("href") || "";
    return [href.startsWith("#") ? href.slice(1) : null, a];
  }).filter(([id]) => id));
  function onScroll() {
    const y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    if (progressLine) progressLine.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if (toTop) toTop.classList.toggle("show", y > 600);
    if (sections.length && navMap.size) {
      let cur = "";
      for (const sec of sections) { if (y >= sec.offsetTop - 140) cur = sec.id; }
      navMap.forEach((a, id) => a.classList.toggle("active", id === cur));
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* ============ Reveal ============ */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else { revealEls.forEach((el) => el.classList.add("in")); }

  /* ============ Progress ============ */
  const PROGRESS_KEY = "devops_course_progress";
  function getProgress() {
    try { return JSON.parse(storage.get(PROGRESS_KEY)) || {}; } catch (e) { return {}; }
  }
  function setRead(num) {
    const p = getProgress(); p[num] = true;
    storage.set(PROGRESS_KEY, JSON.stringify(p));
  }

  const markReadBtn = $(".mark-read-btn");
  if (markReadBtn) {
    const num = markReadBtn.dataset.lecture;
    if (getProgress()[num]) {
      markReadBtn.classList.add("done");
      markReadBtn.innerHTML = `<span class="ico">✓</span> Лекция прочитана`;
    }
    markReadBtn.addEventListener("click", () => {
      if (markReadBtn.classList.contains("done")) return;
      setRead(num);
      markReadBtn.classList.add("done");
      markReadBtn.innerHTML = `<span class="ico">✓</span> Лекция прочитана`;
      showToast("Отлично! Прогресс сохранён.");
      renderLectureProgress();
    });
  }

  /* Виджет прогресса курса внутри лекций */
  function renderLectureProgress() {
    const containers = $$(".lecture-progress, .lesson-footer-progress");
    if (!containers.length) return;
    const progress = getProgress();
    const readCount = lectures.filter((l) => progress[l.num]).length;
    const total = lectures.length;
    const pct = total ? Math.round((readCount / total) * 100) : 0;
    containers.forEach((el) => {
      el.innerHTML = `
        <div class="lp-label">
          <span>Прогресс курса</span>
          <span><b>${readCount}/${total}</b> · ${pct}%</span>
        </div>
        <div class="lp-track"><i style="width:${pct}%"></i></div>
      `;
    });
  }

  /* ============ Lectures data (source of truth) ============ */
  const lectures = [
    { num: "01", title: "Введение в DevOps", desc: "Что такое DevOps, зачем он нужен, культура, CALMS и путь от идеи до продакшена.", topics: ["Культура", "CALMS", "SDLC"], duration: "35 мин", status: "available", link: "lecture-01.html" },
    { num: "02", title: "Linux для DevOps", desc: "Файловая система, базовые команды, права доступа, процессы и bash-скрипты.", topics: ["Bash", "chmod", "ps/kill"], duration: "50 мин", status: "available", link: "lecture-02.html" },
    { num: "03", title: "Git и контроль версий", desc: "Коммиты, ветки, merge, rebase, удалённые репозитории и Git Flow.", topics: ["Git", "Branches", "Merge"], duration: "45 мин", status: "available", link: "lecture-03.html" },
    { num: "04", title: "Сети и протоколы", desc: "HTTP, DNS, TCP/IP, порты, статус-коды и как ходит запрос от браузера до сервера.", topics: ["HTTP", "DNS", "TCP/IP"], duration: "55 мин", status: "available", link: "lecture-04.html" },
    { num: "05", title: "Docker и контейнеры", desc: "Образы, контейнеры, слои, Dockerfile, тома и сети. Почему это не виртуалка.", topics: ["Dockerfile", "Образы", "Volumes"], duration: "60 мин", status: "available", link: "lecture-05.html" },
    { num: "06", title: "CI/CD и автоматизация", desc: "Пайплайны, GitHub Actions, стадии сборки, тестирования и деплоя.", topics: ["CI", "CD", "GitHub Actions"], duration: "55 мин", status: "available", link: "lecture-06.html" },
    { num: "07", title: "Kubernetes и оркестрация", desc: "Поды, сервисы, деплойменты, реплики и как K8s управляет контейнерами.", topics: ["Pods", "Services", "kubectl"], duration: "65 мин", status: "available", link: "lecture-07.html" },
    { num: "08", title: "Мониторинг и безопасность", desc: "Prometheus, Grafana, логи, алерты, секреты и best practices безопасности.", topics: ["Prometheus", "Grafana", "Security"], duration: "60 мин", status: "available", link: "lecture-08.html" }
  ];

  const lectureList = $("#lectureList");
  if (lectureList) {
    const progress = getProgress();
    lectureList.innerHTML = lectures.map((l) => {
      const ok = l.status === "available" && l.link;
      const isRead = progress[l.num];
      const tag = ok ? "a" : "div";
      const cls = `lecture-card${ok ? "" : " soon"}${isRead ? " read" : ""}`;
      const href = ok ? `href="${l.link}"` : "";
      return `
        <${tag} class="${cls}" ${href}>
          <div class="lecture-num">${l.num}</div>
          <div class="lecture-body">
            <h3>${l.title}</h3>
            <p>${l.desc}</p>
            <div class="lecture-tags">${l.topics.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
          </div>
          <div class="lecture-meta">
            <span class="duration">${l.duration}</span>
            ${isRead
              ? `<span class="read-badge">✓ Прочитано</span>`
              : ok
                ? `<span class="badge acid">Доступна</span><span class="arrow">→</span>`
                : `<span class="badge dim">Скоро</span>`}
          </div>
        </${tag}>`;
    }).join("");
    const avail = lectures.filter((l) => l.status === "available").length;
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#courseTotal", lectures.length);
    set("#courseAvailable", avail);
    set("#courseSoon", lectures.length - avail);
  }

  /* ============================================================
     LECTURE 01 · DevOps pipeline simulator
     ============================================================ */
  (function initDevOpsPipeline() {
    const container = $("#pipeline01");
    const detail = $("#pipelineDetail01");
    if (!container || !detail) return;
    const stages = [
      { title: "Plan", sub: "Планирование", ico: "🗺️", desc: "Команда договаривается о фичах, оценивает риски и приоритизирует задачи. Инструменты: Jira, Trello, Notion." },
      { title: "Code", sub: "Разработка", ico: "💻", desc: "Разработчики пишут код и пушат его в Git. Практики: ветвление, code review, lint." },
      { title: "Build", sub: "Сборка", ico: "🔨", desc: "CI-сервер собирает артефакт: компилирует, устанавливает зависимости, прогоняет unit-тесты." },
      { title: "Test", sub: "Тестирование", ico: "🧪", desc: "Интеграционные, e2e и нагрузочные тесты. Ошибка здесь = сборка не идёт дальше." },
      { title: "Deploy", sub: "Деплой", ico: "🚀", desc: "Автоматический деплой на stage или prod. Часто blue/green или canary." },
      { title: "Monitor", sub: "Мониторинг", ico: "📊", desc: "Prometheus, Grafana, алерты. Обратная связь возвращается в Plan — цикл замыкается." }
    ];
    let activeIdx = 0;
    function renderStages() {
      container.innerHTML = stages.map((s, i) =>
        `<button class="pipe-stage${i === activeIdx ? " active" : ""}${i < activeIdx ? " done" : ""}" data-i="${i}">
          <span class="pipe-ico">${s.ico}</span>
          <b>${s.title}</b>
          <small>${s.sub}</small>
        </button>`
      ).join("");
      const s = stages[activeIdx];
      detail.innerHTML = `<div class="card"><h3>${s.ico} ${s.title} — ${s.sub}</h3><p style="color:var(--muted);margin-top:8px">${s.desc}</p></div>`;
      container.querySelectorAll(".pipe-stage").forEach((b) =>
        b.addEventListener("click", () => { activeIdx = +b.dataset.i; renderStages(); })
      );
    }
    renderStages();
    const runBtn = $("#runPipeline01");
    if (runBtn) {
      runBtn.addEventListener("click", async () => {
        runBtn.disabled = true;
        for (let i = 0; i < stages.length; i++) {
          activeIdx = i; renderStages();
          await new Promise((r) => setTimeout(r, 550));
        }
        showToast("Пайплайн прошёл успешно ✓");
        runBtn.disabled = false;
      });
    }
  })();

  /* ============================================================
     LECTURE 02 · Terminal simulator
     ============================================================ */
  (function initTerminal() {
    const body = $("#termBody");
    const input = $("#termInput");
    if (!body || !input) return;
    const cwd = { value: "~" };
    function line(text, cls) {
      const d = document.createElement("div");
      d.className = "term-line" + (cls ? " " + cls : "");
      d.textContent = text;
      body.appendChild(d);
      body.scrollTop = body.scrollHeight;
    }
    line("Welcome to DevOps Shell v1.0", "sys");
    line("Введи 'help' чтобы увидеть доступные команды.", "sys");
    const fs = {
      "~": ["projects/", "scripts/", ".bashrc", "notes.md", "README.md"],
      "~/projects": ["app/", "infra/"],
      "~/scripts": ["deploy.sh", "backup.sh"]
    };
    const commands = {
      help: () => {
        line("Доступные команды:", "ok");
        line("  pwd                 — показать текущую директорию");
        line("  ls                  — список файлов");
        line("  cd <dir>            — перейти в директорию (cd .. — наверх)");
        line("  whoami              — текущий пользователь");
        line("  echo <text>         — вывести текст");
        line("  cat <file>          — вывести содержимое файла");
        line("  uname -a            — информация о системе");
        line("  clear               — очистить экран");
      },
      pwd: () => line("/home/dev/" + cwd.value.replace("~", "")),
      whoami: () => line("devops"),
      ls: () => { const items = fs[cwd.value] || []; line(items.length ? items.join("  ") : "(пусто)"); },
      cd: (args) => {
        const target = args[0];
        if (!target || target === "~") { cwd.value = "~"; line("Перешли в ~", "ok"); return; }
        if (target === "..") {
          if (cwd.value === "~") line("Уже в домашней директории", "err");
          else { cwd.value = cwd.value.includes("/") ? cwd.value.split("/").slice(0, -1).join("/") || "~" : "~"; line("Перешли в " + cwd.value, "ok"); }
          return;
        }
        const candidates = [target, (cwd.value === "~" ? "~/" : cwd.value + "/") + target];
        const found = candidates.find((c) => fs[c]);
        if (found) { cwd.value = found; line("Перешли в " + found, "ok"); }
        else line(`cd: ${target}: No such file or directory`, "err");
      },
      echo: (args) => line(args.join(" ")),
      cat: (args) => {
        const f = args[0];
        if (!f) { line("cat: missing file operand", "err"); return; }
        if (f === ".bashrc") line("export PATH=$PATH:/usr/local/bin\nalias ll='ls -la'");
        else if (f === "notes.md") line("# DevOps notes\n- Изучить Docker\n- Собрать CI пайплайн");
        else if (f === "README.md") line("# My Project\nAwesome DevOps stuff.");
        else if (f === "deploy.sh") line("#!/bin/bash\necho 'Deploying...'\ndocker build -t app .\ndocker push app:latest");
        else line(`cat: ${f}: No such file or directory`, "err");
      },
      uname: () => line("Linux devops-box 5.15.0 #1 SMP x86_64 GNU/Linux"),
      clear: () => { body.innerHTML = ""; }
    };
    function runCommand(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return;
      line("$ " + trimmed, "cmd");
      const parts = trimmed.split(/\s+/);
      const cmd = parts[0];
      const args = parts.slice(1);
      if (commands[cmd]) commands[cmd](args);
      else line(`${cmd}: command not found`, "err");
    }
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { runCommand(input.value); input.value = ""; }
    });
    input.focus();
  })();

  /* ============================================================
     LECTURE 03 · Git graph builder
     ============================================================ */
  (function initGitGraph() {
    const graph = $("#gitGraph");
    const log = $("#gitLog");
    if (!graph) return;
    const commits = [];
    let counter = 0;
    function shortHash() {
      const chars = "0123456789abcdef";
      let s = "";
      for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * 16)];
      return s;
    }
    function addCommit(branch = "main", kind = "normal") {
      counter++;
      const hash = shortHash();
      commits.push({ hash, branch, kind, num: counter });
      render();
    }
    function render() {
      const mainCommits = commits.filter((c) => c.branch === "main" || c.kind === "merge");
      const featureCommits = commits.filter((c) => c.branch === "feature" && c.kind !== "merge");
      let html = `<div class="git-lane">`;
      mainCommits.forEach((c, i) => {
        html += `<div class="git-commit ${c.kind === "merge" ? "merge" : ""}" title="${c.hash}">${c.num}</div>`;
        if (i < mainCommits.length - 1) html += `<div class="git-line"></div>`;
      });
      if (featureCommits.length) {
        html += `<div style="margin-left:24px;display:flex;align-items:center;gap:0;padding-left:24px;border-left:2px dashed var(--orange)">`;
        featureCommits.forEach((c, i) => {
          html += `<div class="git-commit branch" title="${c.hash}">${c.num}</div>`;
          if (i < featureCommits.length - 1) html += `<div class="git-line branch-line"></div>`;
        });
        html += `</div>`;
      }
      html += `</div>`;
      graph.innerHTML = html;
      if (log) {
        log.innerHTML = commits.slice(-6).reverse().map((c) =>
          `<div style="font-family:var(--mono);font-size:.78rem;padding:6px 0;border-bottom:1px solid var(--line)"><span style="color:var(--acid)">${c.hash}</span> · <span style="color:var(--muted)">${c.branch}</span> · commit #${c.num}</div>`
        ).join("");
      }
    }
    const commitBtn = $("#gitCommit");
    const branchBtn = $("#gitBranch");
    const mergeBtn = $("#gitMerge");
    if (commitBtn) commitBtn.addEventListener("click", () => addCommit("main"));
    if (branchBtn) branchBtn.addEventListener("click", () => {
      addCommit("feature");
      showToast("Создана ветка feature");
    });
    if (mergeBtn) mergeBtn.addEventListener("click", () => {
      if (!commits.some((c) => c.branch === "feature")) {
        showToast("Сначала создайте ветку feature"); return;
      }
      addCommit("main", "merge");
      showToast("Ветка feature слита в main");
    });
    addCommit("main");
    addCommit("main");
  })();

  /* ============================================================
     LECTURE 04 · Network simulator
     ============================================================ */
  (function initNetwork() {
    const go = $("#netGo"), url = $("#netUrl"), packet = $("#netPacket"),
          log = $("#netLog"), status = $("#netServerStatus");
    if (!go || !url || !packet || !log) return;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    go.addEventListener("click", async () => {
      const u = url.value.trim() || "api.devops-lab.io";
      log.innerHTML = "";
      if (status) { status.textContent = "Ожидание..."; status.style.color = "var(--dim)"; }
      const add = (h) => { const d = document.createElement("div"); d.innerHTML = h; log.appendChild(d); log.scrollTop = log.scrollHeight; };
      add(`<span class="arrow">></span> <span class="step-name">DNS</span>: ищем IP для <b>${escapeHtml(u)}</b>...`);
      await sleep(600);
      add(`<span class="arrow">></span> <span class="step-name">DNS</span>: 104.21.44.18`);
      add(`<span class="arrow">></span> <span class="step-name">TCP</span>: трёхстороннее рукопожатие (SYN, SYN-ACK, ACK)`);
      await sleep(500);
      packet.classList.add("animate");
      add(`<span class="arrow">></span> <span class="step-name">HTTP</span>: GET /api/v1/health HTTP/1.1`);
      await sleep(1500);
      packet.classList.remove("animate");
      if (status) { status.textContent = "200 OK\nContent-Type: application/json"; status.style.color = "var(--green)"; }
      add(`<span class="arrow"><</span> <span class="step-name">HTTP</span>: 200 OK · application/json`);
      await sleep(500);
      add(`<span class="arrow">></span> <span class="step-name">Render</span>: ответ получен, соединение закрыто ✓`);
    });
    url.addEventListener("keydown", (e) => { if (e.key === "Enter") go.click(); });
  })();

  /* ============================================================
     LECTURE 05 · Docker layers builder
     ============================================================ */
  (function initDocker() {
    const buildBtn = $("#dockerBuild");
    const resetBtn = $("#dockerReset");
    const layerList = $("#dockerLayers");
    if (!layerList) return;
    const layers = [
      { cmd: "FROM ubuntu:22.04", size: "77 MB" },
      { cmd: "RUN apt-get update", size: "+45 MB" },
      { cmd: "COPY ./app /app", size: "+1.2 MB" },
      { cmd: "WORKDIR /app", size: "0 B" },
      { cmd: "RUN npm install", size: "+120 MB" },
      { cmd: "EXPOSE 3000", size: "0 B" },
      { cmd: "CMD [\"node\", \"index.js\"]", size: "0 B" }
    ];
    function render(activeCount = 0) {
      layerList.innerHTML = layers.map((l, i) =>
        `<div class="layer${i < activeCount ? " built" : ""}">
          <span>${i + 1}. ${escapeHtml(l.cmd)}</span>
          <span class="layer-size">${l.size}</span>
        </div>`
      ).join("");
    }
    render();
    if (buildBtn) buildBtn.addEventListener("click", async () => {
      buildBtn.disabled = true;
      for (let i = 0; i <= layers.length; i++) {
        render(i);
        await new Promise((r) => setTimeout(r, 400));
      }
      showToast("Образ собран: app:latest ✓");
      buildBtn.disabled = false;
    });
    if (resetBtn) resetBtn.addEventListener("click", () => render());
  })();

  /* ============================================================
     LECTURE 06 · CI/CD pipeline runner
     ============================================================ */
  (function initCICD() {
    const container = $("#cicdPipeline");
    const log = $("#cicdLog");
    if (!container) return;
    const stages = [
      { name: "Checkout", ico: "📥" },
      { name: "Install deps", ico: "📦" },
      { name: "Lint", ico: "🔍" },
      { name: "Test", ico: "🧪" },
      { name: "Build", ico: "🔨" },
      { name: "Deploy", ico: "🚀" }
    ];
    function render(activeIdx = -1, doneCount = 0) {
      container.innerHTML = stages.map((s, i) =>
        `<div class="pipe-stage${i === activeIdx ? " active" : ""}${i < doneCount ? " done" : ""}">
          <span class="pipe-ico">${s.ico}</span>
          <b>${s.name}</b>
        </div>`
      ).join("");
    }
    render();
    const run = $("#cicdRun");
    if (run) run.addEventListener("click", async () => {
      run.disabled = true;
      if (log) log.textContent = "";
      for (let i = 0; i < stages.length; i++) {
        render(i, i);
        if (log) log.textContent += `▶ ${stages[i].name}... `;
        await new Promise((r) => setTimeout(r, 650));
        if (log) log.textContent += "OK\n";
      }
      render(-1, stages.length);
      if (log) log.textContent += "\n✅ Pipeline succeeded in 3.9s\n";
      showToast("CI/CD пайплайн успешно завершён");
      run.disabled = false;
    });
  })();

  /* ============================================================
     LECTURE 07 · Kubernetes pod scheduler
     ============================================================ */
  (function initK8s() {
    const cluster = $("#k8sCluster");
    if (!cluster) return;
    const nodes = [
      { name: "node-1", pods: [] },
      { name: "node-2", pods: [] },
      { name: "node-3", pods: [] }
    ];
    let podCounter = 0;
    function render() {
      cluster.innerHTML = nodes.map((n, ni) =>
        `<div class="k8s-node">
          <div class="k8s-node-name">🖥️ ${n.name}</div>
          ${n.pods.map((p) => `<div class="k8s-pod">${p}</div>`).join("") || '<span style="color:var(--dim);font-size:.72rem">— пусто —</span>'}
        </div>`
      ).join("");
      const total = nodes.reduce((a, n) => a + n.pods.length, 0);
      const stat = $("#k8sStat");
      if (stat) stat.innerHTML = `Подов: <b>${total}</b> · Нод: <b>${nodes.length}</b>`;
    }
    render();
    const deploy = $("#k8sDeploy");
    const reset = $("#k8sReset");
    if (deploy) deploy.addEventListener("click", () => {
      const nodeIdx = nodes.reduce((min, n, i) => n.pods.length < nodes[min].pods.length ? i : min, 0);
      podCounter++;
      nodes[nodeIdx].pods.push(`app-${podCounter}`);
      render();
    });
    if (reset) reset.addEventListener("click", () => {
      nodes.forEach((n) => n.pods = []); podCounter = 0; render();
    });
  })();

  /* ============================================================
     LECTURE 08 · Monitoring dashboard
     ============================================================ */
  (function initMonitoring() {
    const grid = $("#monitorGrid");
    if (!grid) return;
    const metrics = [
      { name: "CPU", unit: "%", value: 42, base: 42, status: "ok" },
      { name: "Memory", unit: "%", value: 68, base: 68, status: "ok" },
      { name: "Requests/s", unit: "", value: 1240, base: 1240, status: "ok" },
      { name: "Error rate", unit: "%", value: 0.4, base: 0.4, status: "ok" },
      { name: "p95 latency", unit: "ms", value: 180, base: 180, status: "ok" },
      { name: "Uptime", unit: "%", value: 99.98, base: 99.98, status: "ok" }
    ];
    function getStatus(m) {
      if (m.name === "CPU") return m.value > 85 ? "bad" : m.value > 70 ? "warn" : "ok";
      if (m.name === "Memory") return m.value > 90 ? "bad" : m.value > 80 ? "warn" : "ok";
      if (m.name === "Error rate") return m.value > 2 ? "bad" : m.value > 1 ? "warn" : "ok";
      if (m.name === "p95 latency") return m.value > 500 ? "bad" : m.value > 300 ? "warn" : "ok";
      return "ok";
    }
    function render() {
      grid.innerHTML = metrics.map((m) => {
        const status = getStatus(m);
        const label = { ok: "healthy", warn: "warning", bad: "critical" }[status];
        const bars = Array.from({ length: 12 }, () => {
          const h = 20 + Math.random() * 80;
          return `<span style="height:${h}%"></span>`;
        }).join("");
        return `<div class="metric-card">
          <h4>${m.name}</h4>
          <div class="metric-value">${m.value}${m.unit}</div>
          <div class="metric-spark">${bars}</div>
          <div class="metric-status ${status}">${label}</div>
        </div>`;
      }).join("");
    }
    render();
    const stress = $("#monitorStress");
    const reset = $("#monitorReset");
    if (stress) stress.addEventListener("click", () => {
      metrics.forEach((m) => {
        if (m.name === "CPU") m.value = Math.min(100, m.value + 18);
        else if (m.name === "Memory") m.value = Math.min(100, m.value + 8);
        else if (m.name === "Error rate") m.value = Math.min(50, +(m.value + 0.8).toFixed(2));
        else if (m.name === "p95 latency") m.value = Math.min(2000, m.value + 90);
      });
      render();
    });
    if (reset) reset.addEventListener("click", () => {
      metrics.forEach((m) => { m.value = m.base; });
      render();
    });
    setInterval(() => {
      metrics.forEach((m) => {
        const jitter = (Math.random() - 0.5) * (m.base * 0.05 + 2);
        m.value = Math.max(0, +(m.value + jitter).toFixed(2));
      });
      render();
    }, 2500);
  })();

  /* ============================================================
     FINAL TEST (course.html) — 24 вопроса
     ============================================================ */
  const finalTestShell = $("#finalTestShell");
  if (finalTestShell) {
    const progress = getProgress();
    const readCount = lectures.filter((l) => progress[l.num]).length;

    if (readCount < lectures.length) {
      finalTestShell.innerHTML = `
        <div class="final-test-locked">
          <h3>🔒 Финальный экзамен заблокирован</h3>
          <p>Прочитано ${readCount} из ${lectures.length} лекций. Пройдите все лекции, чтобы открыть тест на 24 вопроса.</p>
          <div style="margin-top:20px;height:8px;background:rgba(8,5,15,.7);border-radius:99px;overflow:hidden">
            <div style="height:100%;width:${(readCount / lectures.length) * 100}%;background:var(--grad);transition:width .3s"></div>
          </div>
        </div>
      `;
    } else {
      const finalQuizData = [
        // L01
        { q: "Что такое DevOps?", options: ["Язык программирования", "Культура и практики сближения Dev и Ops", "Только инструмент CI", "База данных"], answer: 1 },
        { q: "Что из перечисленного НЕ входит в акроним CALMS?", options: ["Culture", "Automation", "Lean", "Servers"], answer: 3 },
        { q: "Главная цель DevOps:", options: ["Увеличить количество серверов", "Ускорить доставку ценности пользователю", "Уменьшить зарплаты", "Убрать тестирование"], answer: 1 },
        // L02
        { q: "Какая команда показывает текущую директорию?", options: ["ls", "pwd", "cd", "whoami"], answer: 1 },
        { q: "Что делает chmod +x file.sh?", options: ["Удаляет файл", "Делает файл исполняемым", "Копирует файл", "Переименовывает файл"], answer: 1 },
        { q: "Что такое root в Linux?", options: ["Пользователь с максимальными правами", "Корневой каталог только", "Пароль", "Демон"], answer: 0 },
        // L03
        { q: "Что делает git commit?", options: ["Отправляет код на сервер", "Фиксирует изменения в локальной истории", "Создаёт ветку", "Удаляет файлы"], answer: 1 },
        { q: "Что такое ветка в Git?", options: ["Копия всего проекта", "Указатель на коммит для параллельной работы", "Файл конфигурации", "Папка с кодом"], answer: 1 },
        { q: "Какая команда создаёт ветку и переключается на неё?", options: ["git branch new", "git checkout -b new", "git merge new", "git init new"], answer: 1 },
        // L04
        { q: "Что делает DNS?", options: ["Шифрует трафик", "Переводит домен в IP-адрес", "Хранит файлы", "Кэширует картинки"], answer: 1 },
        { q: "Какой протокол используется для безопасной передачи данных?", options: ["HTTP", "HTTPS", "FTP", "Telnet"], answer: 1 },
        { q: "На каком уровне модели OSI работает IP?", options: ["Application", "Transport", "Network", "Data Link"], answer: 2 },
        // L05
        { q: "Что такое Docker-образ?", options: ["Запущенный процесс", "Шаблон для создания контейнеров", "Виртуальная машина", "Сетевой мост"], answer: 1 },
        { q: "Чем контейнер отличается от VM?", options: ["Контейнер использует общее ядро ОС", "Контейнер всегда медленнее", "VM легче контейнера", "Нет отличий"], answer: 0 },
        { q: "Какая команда собирает образ из Dockerfile?", options: ["docker run", "docker build", "docker push", "docker pull"], answer: 1 },
        // L06
        { q: "Что такое CI?", options: ["Continuous Integration — частая интеграция изменений", "Central Interface", "Container Install", "Cloud Init"], answer: 0 },
        { q: "Что означает CD в контексте CI/CD?", options: ["Continuous Delivery/Deployment", "Critical Debug", "Code Doctor", "Cloud Data"], answer: 0 },
        { q: "Что обычно входит в CI-пайплайн?", options: ["Только деплой", "Сборка, тесты, линт", "Только линт", "Только мониторинг"], answer: 1 },
        // L07
        { q: "Что такое Pod в Kubernetes?", options: ["Физический сервер", "Наименьшая единица развёртывания с одним+ контейнером", "База данных", "Docker-образ"], answer: 1 },
        { q: "Что делает kubectl apply -f pod.yaml?", options: ["Удаляет ресурс", "Создаёт/обновляет ресурс по манифесту", "Показывает логи", "Открывает shell"], answer: 1 },
        { q: "Какой компонент K8s управляет состоянием кластера?", options: ["kubelet", "kube-proxy", "Control Plane (API server + etcd)", "containerd"], answer: 2 },
        // L08
        { q: "Что такое мониторинг?", options: ["Сбор и анализ метрик системы", "Написание тестов", "Деплой в прод", "Шифрование"], answer: 0 },
        { q: "Что из перечисленного — best practice безопасности?", options: ["Хранить секреты в Git", "Хранить секреты в Secret-хранилище и инжектить в runtime", "Открывать БД в интернет", "Отключать логи"], answer: 1 },
        { q: "Что такое алерт?", options: ["Уведомление при отклонении метрик от нормы", "Тип контейнера", "Язык запросов", "Команда kubectl"], answer: 0 }
      ];

      let fqIdx = 0, fScore = 0, fAnswered = false, fFinished = false;
      finalTestShell.innerHTML = `
        <div class="quiz-top" style="margin-bottom:16px">
          <span class="quiz-count" id="fqCount">Вопрос 1 / ${finalQuizData.length}</span>
          <div class="quiz-progress"><i id="fqBar"></i></div>
        </div>
        <article class="card quiz-card" id="fQuizCard"></article>
        <div class="quiz-actions" style="margin-top:20px">
          <button class="btn btn-primary" id="fqNext" type="button" disabled style="margin-left:auto">Следующий →</button>
        </div>
      `;
      const fQuizCard = $("#fQuizCard");
      const fqCount = $("#fqCount");
      const fqBar = $("#fqBar");
      const fqNext = $("#fqNext");
      function renderFinal() {
        if (fqIdx >= finalQuizData.length) return renderFinalResult();
        const item = finalQuizData[fqIdx];
        fAnswered = false;
        if (fqCount) fqCount.textContent = `Вопрос ${fqIdx + 1} / ${finalQuizData.length}`;
        if (fqBar) fqBar.style.width = (fqIdx / finalQuizData.length) * 100 + "%";
        fQuizCard.innerHTML = `
          <div class="quiz-q">${item.q}</div>
          <div class="quiz-options">${item.options.map((o, i) =>
            `<button class="quiz-opt" data-i="${i}"><span class="key">${String.fromCharCode(65 + i)}</span><span>${o}</span></button>`
          ).join("")}</div>
        `;
        fQuizCard.querySelectorAll(".quiz-opt").forEach((b) => b.addEventListener("click", () => {
          if (fAnswered) return;
          fAnswered = true;
          const chosen = +b.dataset.i;
          const opts = fQuizCard.querySelectorAll(".quiz-opt");
          opts.forEach((o, i) => { o.disabled = true; if (i === item.answer) o.classList.add("correct"); });
          if (chosen === item.answer) fScore++;
          else b.classList.add("wrong");
          if (fqNext) fqNext.disabled = false;
        }));
        if (fqNext) {
          fqNext.disabled = true;
          fqNext.textContent = fqIdx === finalQuizData.length - 1 ? "Показать результат" : "Следующий →";
        }
      }
      function renderFinalResult() {
        fFinished = true;
        if (fqBar) fqBar.style.width = "100%";
        if (fqCount) fqCount.textContent = "Тест завершён";
        if (fqNext) fqNext.style.display = "none";
        const pct = Math.round((fScore / finalQuizData.length) * 100);
        const msg = pct >= 80 ? "Отлично! 🎉" : pct >= 50 ? "Хорошо, но есть что подтянуть" : "Стоит перечитать лекции";
        fQuizCard.innerHTML = `
          <div class="quiz-result">
            <div class="result-score">${fScore}/${finalQuizData.length}</div>
            <div class="result-msg">${msg}</div>
            <div class="result-sub">Вы ответили верно на ${pct}% вопросов. ${pct >= 80 ? "Уровень уверенного Junior DevOps." : "Прогресс есть — продолжайте практику."}</div>
            <button class="btn btn-ghost" id="fqRestart" type="button" style="margin-top:16px">Пройти заново</button>
          </div>
        `;
        $("#fqRestart").addEventListener("click", () => {
          fqIdx = 0; fScore = 0; fFinished = false;
          if (fqNext) fqNext.style.display = "inline-flex";
          renderFinal();
        });
      }
      if (fqNext) fqNext.addEventListener("click", () => {
        if (fFinished) return;
        if (!fAnswered) return;
        fqIdx++;
        renderFinal();
      });
      renderFinal();
    }
  }

  /* ============ Copy buttons ============ */
  $$(".copy-btn[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.dataset.copy);
      if (!el) return;
      copyText(el.textContent)
        .then(() => showToast("Код скопирован"))
        .catch(() => showToast("Не удалось скопировать"));
    });
  });
  renderLectureProgress();
})();