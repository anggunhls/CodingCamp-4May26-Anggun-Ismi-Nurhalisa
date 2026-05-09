let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    let links = JSON.parse(localStorage.getItem("links")) || [
      { name: "Google", url: "https://google.com" },
      { name: "Gmail", url: "https://mail.google.com" },
      { name: "YouTube", url: "https://youtube.com" }
    ];

    let userName = localStorage.getItem("userName") || "Dreamer";
    let isLight = localStorage.getItem("mode") === "light";
    let xp = Number(localStorage.getItem("xp")) || 0;
    let focusSessions = Number(localStorage.getItem("focusSessions")) || 0;
    let musicStarted = false;
    let audioContext;
    let musicGain;
    let ambientOscillators = [];

    let timer;
    let isRunning = false;
    let defaultTime = Number(localStorage.getItem("pomodoroTime")) || 25;
    let timeLeft = defaultTime * 60;

    const timeElement = document.getElementById("time");
    const dateElement = document.getElementById("date");
    const greetingElement = document.getElementById("greeting");
    const profileName = document.getElementById("profileName");
    const timerDisplay = document.getElementById("timerDisplay");
    const quotes = [
      "Small progress is still progress.",
      "Every task completed is one step closer to your dream.",
      "Stay focused and make today meaningful.",
      "Discipline turns dreams into daily progress.",
      "Your future is created by what you do today.",
      "A focused mind can turn simple plans into great results.",
      "One mission at a time, one victory at a time."
    ];

    function updateClock() {
      const now = new Date();

      const time = now.toLocaleTimeString("en-US", {
        hour12: false
      });

      const date = now.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      });

      const hour = now.getHours();
      let greeting = "Good Evening";

      if (hour >= 5 && hour < 12) {
        greeting = "Good Morning";
      } else if (hour >= 12 && hour < 17) {
        greeting = "Good Afternoon";
      }

      timeElement.textContent = time;
      dateElement.textContent = date;
      greetingElement.textContent = `${greeting}, ${userName}!`;
      profileName.textContent = userName;
    }

    function saveName() {
      const nameInput = document.getElementById("nameInput");
      const name = nameInput.value.trim();

      if (name === "") {
        alert("Name cannot be empty.");
        return;
      }

      userName = name;
      localStorage.setItem("userName", userName);
      nameInput.value = "";
      updateClock();
    }

    function formatTimer(seconds) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;

      return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    function updateTimerDisplay() {
      timerDisplay.textContent = formatTimer(timeLeft);
    }

    function startTimer() {
      if (isRunning) return;

      isRunning = true;

      timer = setInterval(() => {
        if (timeLeft > 0) {
          timeLeft--;
          updateTimerDisplay();
        } else {
          clearInterval(timer);
          isRunning = false;
          focusSessions++;
          xp += 15;
          localStorage.setItem("focusSessions", focusSessions);
          localStorage.setItem("xp", xp);
          updateProgress();
          showToast("Focus session completed. XP added.");
        }
      }, 1000);
    }

    function stopTimer() {
      clearInterval(timer);
      isRunning = false;
    }

    function resetTimer() {
      stopTimer();
      timeLeft = defaultTime * 60;
      updateTimerDisplay();
    }

    function setCustomTimer() {
      const customMinute = document.getElementById("customMinute");
      const minute = Number(customMinute.value);

      if (!minute || minute < 1) {
        alert("Please enter a valid minute.");
        return;
      }

      defaultTime = minute;
      timeLeft = defaultTime * 60;
      localStorage.setItem("pomodoroTime", defaultTime);
      customMinute.value = "";
      updateTimerDisplay();
      showToast("Pomodoro time updated.");
    }

    function saveTasks() {
      localStorage.setItem("tasks", JSON.stringify(tasks));
    }

    function renderTasks() {
      const taskList = document.getElementById("taskList");
      taskList.innerHTML = "";

      if (tasks.length === 0) {
        taskList.innerHTML = `<div class="task-item">No tasks yet. Add your first mission!</div>`;
        return;
      }

      tasks.forEach((task, index) => {
        const taskItem = document.createElement("div");
        taskItem.className = `task-item ${task.done ? "done" : ""}`;

        taskItem.innerHTML = `
          <div class="task-left">
            <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTask(${index})">
            <span>${task.text}</span>
          </div>

          <div class="task-actions">
            <button class="mini-btn success" onclick="editTask(${index})">
              <i class="ri-edit-line"></i>
            </button>
            <button class="mini-btn danger" onclick="deleteTask(${index})">
              <i class="ri-delete-bin-line"></i>
            </button>
          </div>
        `;

        taskList.appendChild(taskItem);
      });
    }

    function addTask() {
      const taskInput = document.getElementById("taskInput");
      const text = taskInput.value.trim();

      if (text === "") {
        alert("Task cannot be empty.");
        return;
      }

      const isDuplicate = tasks.some(task => task.text.toLowerCase() === text.toLowerCase());

      if (isDuplicate) {
        alert("This task already exists.");
        return;
      }

      tasks.unshift({
        text: text,
        done: false,
        createdAt: Date.now()
      });

      taskInput.value = "";
      saveTasks();
      renderTasks();
      updateProgress();
      showToast("New task added.");
    }

    function toggleTask(index) {
      tasks[index].done = !tasks[index].done;

      if (tasks[index].done) {
        xp += 10;
        localStorage.setItem("xp", xp);
        showToast("Mission completed. XP added.");
      }

      saveTasks();
      renderTasks();
      updateProgress();
    }

    function editTask(index) {
      const newText = prompt("Edit your task:", tasks[index].text);

      if (newText === null) return;

      const cleanText = newText.trim();

      if (cleanText === "") {
        alert("Task cannot be empty.");
        return;
      }

      const duplicate = tasks.some((task, taskIndex) =>
        taskIndex !== index && task.text.toLowerCase() === cleanText.toLowerCase()
      );

      if (duplicate) {
        alert("This task already exists.");
        return;
      }

      tasks[index].text = cleanText;
      saveTasks();
      renderTasks();
      updateProgress();
      showToast("Task updated.");
    }

    function deleteTask(index) {
      if (confirm("Delete this task?")) {
        tasks.splice(index, 1);
        saveTasks();
        renderTasks();
        updateProgress();
        showToast("Task deleted.");
      }
    }

    function sortTasks() {
      const sortValue = document.getElementById("sortTask").value;

      if (sortValue === "newest") {
        tasks.sort((a, b) => b.createdAt - a.createdAt);
      } else if (sortValue === "az") {
        tasks.sort((a, b) => a.text.localeCompare(b.text));
      } else if (sortValue === "done") {
        tasks.sort((a, b) => b.done - a.done);
      } else if (sortValue === "undone") {
        tasks.sort((a, b) => a.done - b.done);
      }

      saveTasks();
      renderTasks();
      updateProgress();
    }

    function saveLinks() {
      localStorage.setItem("links", JSON.stringify(links));
    }

    function renderLinks() {
      const linkList = document.getElementById("linkList");
      linkList.innerHTML = "";

      links.forEach((link, index) => {
        const linkItem = document.createElement("div");
        linkItem.className = "link-item";

        linkItem.innerHTML = `
          <strong>${link.name}</strong>

          <div class="task-actions">
            <button class="mini-btn" onclick="openLink('${link.url}')">
              <i class="ri-external-link-line"></i>
            </button>
            <button class="mini-btn danger" onclick="deleteLink(${index})">
              <i class="ri-delete-bin-line"></i>
            </button>
          </div>
        `;

        linkList.appendChild(linkItem);
      });
    }

    function addLink() {
      const linkName = document.getElementById("linkName");
      const linkUrl = document.getElementById("linkUrl");

      const name = linkName.value.trim();
      let url = linkUrl.value.trim();

      if (name === "" || url === "") {
        alert("Link name and URL cannot be empty.");
        return;
      }

      if (!url.startsWith("http://") && !url.startsWith("https://")) {
        url = "https://" + url;
      }

      links.push({ name, url });
      linkName.value = "";
      linkUrl.value = "";

      saveLinks();
      renderLinks();
      showToast("Quick link added.");
    }

    function openLink(url) {
      window.open(url, "_blank");
    }

    function deleteLink(index) {
      if (confirm("Delete this link?")) {
        links.splice(index, 1);
        saveLinks();
        renderLinks();
        showToast("Quick link deleted.");
      }
    }

    function toggleMode() {
      document.body.classList.toggle("light");
      const isLightNow = document.body.classList.contains("light");

      localStorage.setItem("mode", isLightNow ? "light" : "dark");

      document.getElementById("modeIcon").className = isLightNow
        ? "ri-sun-fill"
        : "ri-moon-clear-fill";
    }

    function applyMode() {
      if (isLight) {
        document.body.classList.add("light");
        document.getElementById("modeIcon").className = "ri-sun-fill";
      }
    }


    function loadQuote() {
      const savedDate = localStorage.getItem("quoteDate");
      const today = new Date().toDateString();
      let quote = localStorage.getItem("dailyQuote");

      if (savedDate !== today || !quote) {
        quote = quotes[Math.floor(Math.random() * quotes.length)];
        localStorage.setItem("dailyQuote", quote);
        localStorage.setItem("quoteDate", today);
      }

      document.getElementById("dailyQuote").textContent = quote;
    }

    function updateProgress() {
      const total = tasks.length;
      const completed = tasks.filter(task => task.done).length;
      const percentage = total === 0 ? 0 : (completed / total) * 100;
      const level = Math.floor(xp / 100) + 1;

      document.getElementById("progressBar").style.width = percentage + "%";
      document.getElementById("progressText").textContent = `${completed} / ${total} Tasks Completed`;
      document.getElementById("levelText").textContent = `Level ${level} Dream Explorer`;
      document.getElementById("xpText").textContent = `${xp} XP`;
      renderBadges(completed);
    }

    function renderBadges(completed) {
      const badges = document.getElementById("badges");

      const achievementList = [
        {
          title: "First Mission",
          icon: "ri-flag-line",
          unlocked: completed >= 1
        },
        {
          title: "Productivity Starter",
          icon: "ri-rocket-line",
          unlocked: completed >= 5
        },
        {
          title: "Task Master",
          icon: "ri-medal-line",
          unlocked: completed >= 10
        },
        {
          title: "Focus Explorer",
          icon: "ri-timer-flash-line",
          unlocked: focusSessions >= 1
        },
        {
          title: "XP Collector",
          icon: "ri-sparkling-line",
          unlocked: xp >= 100
        },
        {
          title: "Dream Champion",
          icon: "ri-vip-crown-line",
          unlocked: xp >= 300
        }
      ];

      badges.innerHTML = "";

      achievementList.forEach(item => {
        const badge = document.createElement("div");
        badge.className = item.unlocked ? "badge-card" : "badge-card locked";
        badge.innerHTML = `
          <div class="badge-icon">
            <i class="${item.icon}"></i>
          </div>
          <span>${item.title}</span>
        `;
        badges.appendChild(badge);
      });
    }

    function createStars() {
      const dashboard = document.querySelector(".dashboard");

      for (let i = 0; i < 55; i++) {
        const star = document.createElement("div");
        star.className = "floating-star";
        star.style.left = Math.random() * 100 + "%";
        star.style.top = Math.random() * 100 + "%";
        star.style.animationDuration = Math.random() * 10 + 8 + "s";
        star.style.animationDelay = Math.random() * 6 + "s";
        star.style.opacity = Math.random() * 0.8 + 0.2;
        dashboard.appendChild(star);
      }
    }

    function toggleMusic() {
      const music = document.getElementById("bgMusic");
      const icon = document.getElementById("musicIcon");

      if (music.paused) {
        music.volume = 0.18;
        music.play();

        icon.className = "ri-volume-up-fill";

        showToast("Music playing");
      } else {
        music.pause();

        icon.className = "ri-volume-mute-fill";

        showToast("Music paused");
      }
    }

    function stopAmbientMusic() {
      ambientOscillators.forEach(oscillator => {
        oscillator.stop();
      });

      ambientOscillators = [];

      if (audioContext) {
        audioContext.close();
      }
    }

    function showToast(message) {
      const toast = document.getElementById("toastBox");
      toast.textContent = message;
      toast.classList.add("show");

      setTimeout(() => {
        toast.classList.remove("show");
      }, 1800);
    }


    let gameAnimationId = null;
    let gameRunning = false;
    let gameScore = 0;
    let gameBest = Number(localStorage.getItem("astronautBestScore")) || 0;
    let gameFrame = 0;
    let gameObjects = [];
    let gamePlayer = {
      x: 90,
      y: 220,
      size: 34,
      velocity: 0
    };

    function getGameElements() {
      return {
        illustration: document.querySelector(".illustration"),
        canvas: document.getElementById("astroGameCanvas"),
        message: document.getElementById("gameMessage"),
        messageTitle: document.getElementById("gameMessageTitle"),
        messageText: document.getElementById("gameMessageText"),
        score: document.getElementById("gameScore"),
        best: document.getElementById("gameBest")
      };
    }

    function resizeGameCanvas() {
      const { canvas } = getGameElements();
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width));
      canvas.height = Math.max(320, Math.floor(rect.height));
      gamePlayer.x = Math.min(95, canvas.width * 0.22);
      gamePlayer.y = canvas.height * 0.5;
    }

    function openAstronautGame() {
      const elements = getGameElements();
      elements.illustration.classList.add("game-active");
      elements.best.textContent = gameBest;
      elements.score.textContent = "0";
      resizeGameCanvas();

      elements.message.classList.add("show");
      elements.messageTitle.textContent = "Astronaut Mission";
      elements.messageText.textContent = "Click the arena or press Space to fly. Avoid meteors and collect stars.";
    }

    function closeAstronautGame() {
      stopAstronautGame();
      const elements = getGameElements();
      elements.illustration.classList.remove("game-active");
      elements.message.classList.remove("show");
    }

    function startAstronautGame() {
      const elements = getGameElements();
      elements.message.classList.remove("show");
      resizeGameCanvas();

      gameRunning = true;
      gameScore = 0;
      gameFrame = 0;
      gameObjects = [];
      gamePlayer.velocity = 0;
      gamePlayer.y = elements.canvas.height * 0.5;
      elements.score.textContent = gameScore;
      elements.best.textContent = gameBest;

      cancelAnimationFrame(gameAnimationId);
      gameLoop();
    }

    function stopAstronautGame() {
      gameRunning = false;
      cancelAnimationFrame(gameAnimationId);
    }

    function playerFly() {
      if (!document.querySelector(".illustration").classList.contains("game-active")) return;

      if (!gameRunning) {
        startAstronautGame();
        return;
      }

      gamePlayer.velocity = -8.5;
    }

    function spawnGameObject(canvas) {
      const isStar = Math.random() > 0.68;
      const size = isStar ? 22 : 28 + Math.random() * 12;

      gameObjects.push({
        type: isStar ? "star" : "meteor",
        x: canvas.width + 30,
        y: 70 + Math.random() * (canvas.height - 150),
        size,
        speed: isStar ? 3.1 : 3.8 + Math.random() * 1.4,
        rotation: Math.random() * Math.PI
      });
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawAstronautPlayer(ctx) {
      const p = gamePlayer;

      ctx.save();
      ctx.translate(p.x, p.y);

      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.shadowColor = "rgba(255,255,255,0.35)";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, -10, p.size * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd4b2";
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, -10, p.size * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#26337d";
      ctx.beginPath();
      ctx.arc(-6, -12, 2.2, 0, Math.PI * 2);
      ctx.arc(6, -12, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.94)";
      drawRoundedRect(ctx, -13, 6, 26, 28, 10);
      ctx.fill();

      ctx.fillStyle = "#6bb6ff";
      drawRoundedRect(ctx, -7, 13, 14, 12, 4);
      ctx.fill();

      ctx.fillStyle = "#fff176";
      ctx.beginPath();
      ctx.arc(0, 19, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawStar(ctx, obj) {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(obj.rotation);
      ctx.fillStyle = "#fff176";
      ctx.shadowColor = "rgba(255,241,118,0.8)";
      ctx.shadowBlur = 15;

      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? obj.size / 2 : obj.size / 5;
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawMeteor(ctx, obj) {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(obj.rotation);

      ctx.fillStyle = "#ff8f70";
      ctx.shadowColor = "rgba(255,143,112,0.55)";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, obj.size / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(91,44,92,0.35)";
      ctx.beginPath();
      ctx.arc(-5, -5, obj.size / 6, 0, Math.PI * 2);
      ctx.arc(6, 4, obj.size / 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawGameBackground(ctx, canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, "rgba(18,22,100,0.35)");
      gradient.addColorStop(1, "rgba(105,155,255,0.10)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(255,255,255,0.55)";
      for (let i = 0; i < 42; i++) {
        const x = (i * 83 + gameFrame * 0.35) % canvas.width;
        const y = (i * 47) % canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, i % 4 === 0 ? 1.6 : 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "rgba(255,241,118,0.14)";
      ctx.beginPath();
      ctx.arc(canvas.width - 60, 75, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    function isCollision(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < (a.size * 0.45 + b.size * 0.45);
    }

    function endAstronautGame() {
      stopAstronautGame();

      if (gameScore > gameBest) {
        gameBest = gameScore;
        localStorage.setItem("astronautBestScore", gameBest);
      }

      if (gameScore > 0) {
        localStorage.setItem("xp", xp);
        updateProgress();
      }

      const elements = getGameElements();
      elements.best.textContent = gameBest;
      elements.message.classList.add("show");
      elements.messageTitle.textContent = "Mission Complete";
      elements.messageText.textContent = `Your score is ${gameScore}. Best score is ${gameBest}.`;
      showToast("Astronaut mission finished.");
    }

    function gameLoop() {
      const { canvas, score } = getGameElements();
      const ctx = canvas.getContext("2d");

      drawGameBackground(ctx, canvas);

      gameFrame++;
      if (gameFrame % 62 === 0) spawnGameObject(canvas);

      gamePlayer.velocity += 0.42;
      gamePlayer.y += gamePlayer.velocity;

      if (gamePlayer.y < 42) {
        gamePlayer.y = 42;
        gamePlayer.velocity = 0;
      }

      if (gamePlayer.y > canvas.height - 45) {
        endAstronautGame();
        return;
      }

      drawAstronautPlayer(ctx);

      for (let i = gameObjects.length - 1; i >= 0; i--) {
        const obj = gameObjects[i];
        obj.x -= obj.speed;
        obj.rotation += 0.025;

        if (obj.type === "star") {
          drawStar(ctx, obj);
        } else {
          drawMeteor(ctx, obj);
        }

        if (isCollision(gamePlayer, obj)) {
          if (obj.type === "star") {
            gameScore += 5;
            score.textContent = gameScore;
            gameObjects.splice(i, 1);
            continue;
          } else {
            endAstronautGame();
            return;
          }
        }

        if (obj.x < -50) {
          if (obj.type === "meteor") {
            gameScore += 1;
            score.textContent = gameScore;
          }
          gameObjects.splice(i, 1);
        }
      }

      if (gameRunning) {
        gameAnimationId = requestAnimationFrame(gameLoop);
      }
    }

    window.addEventListener("resize", function () {
      if (document.querySelector(".illustration").classList.contains("game-active")) {
        resizeGameCanvas();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.code === "Space" && document.querySelector(".illustration").classList.contains("game-active")) {
        event.preventDefault();
        playerFly();
      }
    });

    document.getElementById("taskInput").addEventListener("keydown", function (event) {
      if (event.key === "Enter") addTask();
    });

    document.getElementById("linkUrl").addEventListener("keydown", function (event) {
      if (event.key === "Enter") addLink();
    });

    document.addEventListener("click", function (event) {
      if (event.target && event.target.id === "astroGameCanvas") {
        playerFly();
      }
    });

    applyMode();
    updateClock();
    updateTimerDisplay();
    renderTasks();
    renderLinks();
    loadQuote();
    updateProgress();
    createStars();

    setInterval(updateClock, 1000);