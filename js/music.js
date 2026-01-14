// 音频配置
const AUDIO_SRC = "./js/3.mp3"; 
const STORAGE_KEY = "audio-player-state";

let audio = null;
let audioContext = null;
let isUserInitiatedPlay = false;
// 新增：标记是否开启循环（默认开启）
let isLoop = true;

// 保存播放状态（强化：立即保存，增加防抖）
function savePlayState() {
  if (audio) {
    const state = {
      currentTime: audio.currentTime,
      isPlaying: !audio.paused,
      duration: audio.duration || 0,
      // 新增：保存循环状态
      isLoop: isLoop
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

// 初始化AudioContext（兼容所有浏览器）
function initAudioContext() {
  if (!audioContext && (window.AudioContext || window.webkitAudioContext)) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaElementSource(audio);
    source.connect(audioContext.destination);
  }
}

// 从本地存储恢复播放状态（重构核心逻辑）
function restorePlayState() {
  const savedState = localStorage.getItem(STORAGE_KEY);
  if (savedState) {
    const { currentTime, isPlaying, isLoop: savedLoop } = JSON.parse(savedState);
    // 恢复循环标记
    isLoop = savedLoop !== undefined ? savedLoop : true;
    
    audio = new Audio(AUDIO_SRC);
    // 新增：绑定音频结束事件（核心循环逻辑）
    audio.addEventListener("ended", handleAudioEnded);
    
    audio.onloadedmetadata = function() {
      audio.currentTime = currentTime || 0;
      if (isPlaying && isUserInitiatedPlay) {
        if (audioContext?.state === "suspended") {
          audioContext.resume().then(() => audio.play()).catch(err => console.log("恢复播放失败：", err));
        } else {
          audio.play().catch(err => console.log("恢复播放失败：", err));
        }
      }
    };
    initAudioContext();

    // 实时保存进度（每500ms更及时）
    setInterval(() => {
      if (audio && !audio.paused) {
        savePlayState();
      }
    }, 500);

    // 页面卸载前强制保存（增加防抖，避免多次触发）
    let unloadSaved = false;
    window.addEventListener("beforeunload", () => {
      if (!unloadSaved) {
        savePlayState();
        unloadSaved = true;
      }
    });
  }
}

// 新增：音频播放结束时的回调（循环播放核心）
function handleAudioEnded() {
  if (isLoop && audio) {
    // 重置播放进度到开头
    audio.currentTime = 0;
    // 恢复AudioContext后重新播放
    const playAction = audioContext?.state === "suspended" 
      ? audioContext.resume().then(() => audio.play()) 
      : audio.play();
    
    playAction.then(() => {
      console.log("音频循环播放");
      savePlayState(); // 循环播放后更新状态
    }).catch(err => {
      console.error("循环播放失败：", err);
    });
  }
}

// 初始化播放（重构：标记用户主动操作）
function initAudioPlay() {
  isUserInitiatedPlay = true;
  
  if (!audio) {
    audio = new Audio(AUDIO_SRC);
    // 新增：首次创建音频时绑定结束事件
    audio.addEventListener("ended", handleAudioEnded);
    initAudioContext();
    
    audio.onloadedmetadata = function() {
      savePlayState();
    };
  }

  const playAction = audioContext?.state === "suspended" 
    ? audioContext.resume().then(() => audio.play()) 
    : audio.play();

  playAction.then(() => {
    console.log("音频播放成功");
    savePlayState();
  }).catch(err => {
    console.error("播放失败：", err);
    alert("音频播放失败，请检查：1.文件路径是否正确 2.浏览器是否允许音频播放");
  });
}

// 页面加载时初始化
document.addEventListener("DOMContentLoaded", () => {
  restorePlayState();

  const playBtn = document.getElementById("audio-play-btn");
  if (playBtn) {
    playBtn.addEventListener("click", (e) => {
      e.preventDefault();
      initAudioPlay();
      
      // 如需跳转页面：延迟跳转确保播放启动
      // setTimeout(() => {
      //   window.location.href = "你的下一个页面.html";
      // }, 100);
    });
  } else {
    console.error("未找到播放按钮：audio-play-btn");
  }

  // 监听音频播放/暂停事件，自动保存状态
  if (audio) {
    audio.addEventListener("play", savePlayState);
    audio.addEventListener("pause", savePlayState);
  }
});

// 可选：新增手动控制循环的方法（如需开关循环）
function toggleLoop() {
  isLoop = !isLoop;
  savePlayState();
  alert(isLoop ? "已开启循环播放" : "已关闭循环播放");
}