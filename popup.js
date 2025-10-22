// 切换标签页
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// 加载保存的个人信息和设置
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.sync.get([
    'name', 'phone', 'email', 'idCard', 'location',
    'school', 'major', 'educationLevel', 'graduation', 'educationDetail',
    'internship', 'projects', 'skills', 'selfEvaluation',
    'autoDetect', 'confirmBeforeFill', 'showFillResult'
  ], (data) => {
    // 基本信息
    setValueIfExists('name', data.name);
    setValueIfExists('phone', data.phone);
    setValueIfExists('email', data.email);
    setValueIfExists('idCard', data.idCard);
    setValueIfExists('location', data.location);
    
    // 教育信息
    setValueIfExists('school', data.school);
    setValueIfExists('major', data.major);
    setValueIfExists('educationLevel', data.educationLevel || '硕士');
    setValueIfExists('graduation', data.graduation);
    setValueIfExists('educationDetail', data.educationDetail);
    
    // 经历与技能
    setValueIfExists('internship', data.internship);
    setValueIfExists('projects', data.projects);
    setValueIfExists('skills', data.skills);
    setValueIfExists('selfEvaluation', data.selfEvaluation);
    
    // 设置
    setValueIfExists('autoDetect', data.autoDetect || 'disabled');
    setValueIfExists('confirmBeforeFill', data.confirmBeforeFill || 'enabled');
    setValueIfExists('showFillResult', data.showFillResult || 'enabled');
    
    updateStatus('信息已加载');
  });
});

// 辅助函数：安全设置元素值
function setValueIfExists(elementId, value) {
  const element = document.getElementById(elementId);
  if (element && value !== undefined) {
    element.value = value;
  }
}

// 保存个人信息
const saveButton = document.getElementById('save');
if (saveButton) {
  saveButton.addEventListener('click', () => {
    const profile = {
      // 基本信息
      name: document.getElementById('name').value,
      phone: document.getElementById('phone').value,
      email: document.getElementById('email').value,
      idCard: document.getElementById('idCard').value,
      location: document.getElementById('location').value,
      
      // 教育信息
      school: document.getElementById('school').value,
      major: document.getElementById('major').value,
      educationLevel: document.getElementById('educationLevel').value,
      graduation: document.getElementById('graduation').value,
      educationDetail: document.getElementById('educationDetail').value,
      
      // 经历与技能
      internship: document.getElementById('internship').value,
      projects: document.getElementById('projects').value,
      skills: document.getElementById('skills').value,
      selfEvaluation: document.getElementById('selfEvaluation').value
    };
    
    chrome.storage.sync.set(profile, () => {
      updateStatus('个人信息已保存！');
    });
  });
}

// 保存设置
const saveSettingsButton = document.getElementById('saveSettings');
if (saveSettingsButton) {
  saveSettingsButton.addEventListener('click', () => {
    const settings = {
      autoDetect: document.getElementById('autoDetect').value,
      confirmBeforeFill: document.getElementById('confirmBeforeFill').value,
      showFillResult: document.getElementById('showFillResult').value
    };
    
    chrome.storage.sync.set(settings, () => {
      updateStatus('设置已保存！');
    });
  });
}

// 手动填充当前页面
const fillButton = document.getElementById('fill');
if (fillButton) {
  fillButton.addEventListener('click', () => {
    // 先保存当前信息
    const profile = {
      name: document.getElementById('name').value,
      phone: document.getElementById('phone').value,
      email: document.getElementById('email').value,
      idCard: document.getElementById('idCard').value,
      location: document.getElementById('location').value,
      school: document.getElementById('school').value,
      major: document.getElementById('major').value,
      educationLevel: document.getElementById('educationLevel').value,
      graduation: document.getElementById('graduation').value,
      educationDetail: document.getElementById('educationDetail').value,
      internship: document.getElementById('internship').value,
      projects: document.getElementById('projects').value,
      skills: document.getElementById('skills').value,
      selfEvaluation: document.getElementById('selfEvaluation').value
    };
    
    chrome.storage.sync.set(profile, () => {
      updateStatus('信息已保存，开始填充...');
      
      // 发送填充消息到内容脚本
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, {action: "fillForm"}, (response) => {
          if (chrome.runtime.lastError) {
            updateStatus('填充失败，请刷新页面重试');
          } else {
            updateStatus('填充完成，请检查页面');
          }
        });
      });
    });
  });
}

// 更新状态信息
function updateStatus(message) {
  const statusEl = document.getElementById('status');
  if (statusEl) {
    statusEl.textContent = message;
    setTimeout(() => {
      statusEl.textContent = '';
    }, 3000);
  }
}