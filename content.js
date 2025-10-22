// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fillForm") {
    fillForm();
    sendResponse({success: true});
  }
});

// 自动检测表单
function autoDetectForm() {
  chrome.storage.sync.get(['autoDetect', 'confirmBeforeFill'], (data) => {
    if (data.autoDetect === 'enabled') {
      // 检查页面是否有明显的表单元素
      const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"]');
      if (inputs.length > 3) {
        // 检测到可能的表单
        if (data.confirmBeforeFill === 'enabled') {
          // 显示确认对话框
          if (confirm('检测到招聘表单，是否自动填充？')) {
            fillForm();
          }
        } else {
          // 直接填充
          fillForm();
        }
      }
    }
  });
}

// 通用表单填充函数
function fillForm() {
  chrome.storage.sync.get([
    'name', 'phone', 'email', 'idCard', 'location',
    'school', 'major', 'educationLevel', 'graduation', 'educationDetail',
    'internship', 'projects', 'skills', 'selfEvaluation',
    'showFillResult'
  ], (data) => {
    if (!data.name) {
      alert('请先在扩展中保存您的个人信息');
      return;
    }

    // 通用字段映射 - 涵盖大多数招聘网站
    const fieldMappings = {
      // 基本信息
      name: ['name', '姓名', 'fullname', 'username', 'user_name', 'candidateName'],
      phone: ['phone', 'mobile', 'tel', 'telephone', '电话', '手机', '手机号', 'contactPhone'],
      email: ['email', 'mail', '邮箱', '电子邮箱', 'emailAddress'],
      idCard: ['idCard', 'identityCard', '身份证', '证件号码', 'idNumber'],
      location: ['location', 'city', 'workCity', '期望城市', '意向城市', 'expectedCity', '工作地点'],
      
      // 教育信息
      major: ['major', '专业', 'profession', 'specialty', '专业名称'],
      
      // 经历与技能
      internship: ['internship', '实习经历', 'internshipExperience', 'workExperience', '实习经验'],
      projects: ['project', '项目经历', 'projectExperience', '项目经验', 'projectDescription'],
      skills: ['skill', '技能', 'skills', '专业技能', '技术技能', 'specialSkill'],
      selfEvaluation: ['selfEvaluation', '自我介绍', '个人评价', '自我评价', 'personalStatement', 'aboutMe']
    };
    
    let filledCount = 0;
    
    // 填充每个字段（除了学校、学历和毕业时间字段）
    Object.keys(fieldMappings).forEach(field => {
      if (data[field]) {
        fieldMappings[field].forEach(possibleId => {
          const filled = fillFieldByMultipleSelectors(possibleId, data[field]);
          if (filled) filledCount++;
        });
      }
    });
    
    // 特殊处理学校组合选择器
    if (data.school) {
      filledCount += fillSchoolSelector(data.school);
    }
    
    // 特殊处理学历下拉框
    if (data.educationLevel) {
      filledCount += fillEducationLevel(data.educationLevel);
    }
    
    // 特殊处理毕业时间
    if (data.graduation) {
      filledCount += fillGraduationDate(data.graduation);
    }
    
    // 尝试填充文本区域
    filledCount += fillTextAreas(data);
    
    // 特别处理自我评价字段 - 针对复杂ID
    if (data.selfEvaluation) {
      filledCount += fillComplexSelfEvaluation(data.selfEvaluation);
    }
    
    // 显示填充结果
    if (data.showFillResult !== 'disabled') {
      if (filledCount > 0) {
        alert(`成功填充了 ${filledCount} 个字段，请检查并确认信息！`);
      } else {
        alert('未检测到可填充的表单字段，请手动填写或尝试在其他页面使用。');
      }
    }
  });
}

// 专门处理学校组合选择器 - 修复：确保只填充学校，不填充学历
function fillSchoolSelector(value) {
    if (!value) return 0;
    
    console.log('开始填充学校字段:', value);
    
    // 确保值不是学历
    const educationLevels = ['博士', 'MBA', '硕士', '本科', '大专', '高中', '专职', '初中', '小学', '其他'];
    if (educationLevels.includes(value)) {
        console.log('检测到学历值被误传给学校字段，跳过填充');
        return 0;
    }
    
    // 方法1: 直接操作底层输入框
    const inputSelector = '#education\\[1\\]\\.school input.atsx-select-search__field';
    const input = document.querySelector(inputSelector);
    
    if (input) {
        console.log('找到学校输入框');
        
        // 设置输入值
        input.value = value;
        
        // 触发所有必要的事件
        triggerEvent(input, 'focus');
        triggerEvent(input, 'input');
        triggerEvent(input, 'change');
        
        // 等待一段时间后触发 blur 事件
        setTimeout(() => {
            triggerEvent(input, 'blur');
            
            // 尝试查找并点击匹配的选项
            setTimeout(() => {
                const options = document.querySelectorAll('.atsx-select-item');
                for (const option of options) {
                    if (option.textContent.includes(value) || 
                        option.textContent.includes('伦敦大学学院') || 
                        option.textContent.includes('UCL') ||
                        option.textContent.includes('雷丁大学') ||
                        option.textContent.includes('南京信息工程大学')) {
                        option.click();
                        console.log('点击匹配的学校选项');
                        break;
                    }
                }
            }, 300);
        }, 200);
        
        return 1;
    }
    
    // 方法2: 通过类名查找
    const comboboxes = document.querySelectorAll('.atsx-select-combobox');
    for (const combobox of comboboxes) {
        const input = combobox.querySelector('input');
        if (input) {
            console.log('通过类名找到学校输入框');
            
            // 先点击打开下拉列表
            combobox.click();
            
            // 等待下拉列表打开
            setTimeout(() => {
                input.value = value;
                triggerEvent(input, 'input');
                triggerEvent(input, 'change');
                
                // 等待选项加载后尝试选择
                setTimeout(() => {
                    const options = document.querySelectorAll('.atsx-select-item');
                    let matched = false;
                    
                    for (const option of options) {
                        if (option.textContent.includes(value) || 
                            option.textContent.includes('伦敦大学学院') || 
                            option.textContent.includes('UCL') ||
                            option.textContent.includes('雷丁大学') ||
                            option.textContent.includes('南京信息工程大学')) {
                            option.click();
                            matched = true;
                            console.log('通过类名点击匹配的学校选项');
                            break;
                        }
                    }
                    
                    // 如果没有匹配的选项，使用键盘选择
                    if (!matched) {
                        const enterEvent = new KeyboardEvent('keydown', {
                            key: 'Enter',
                            code: 'Enter',
                            keyCode: 13,
                            bubbles: true
                        });
                        input.dispatchEvent(enterEvent);
                        console.log('使用键盘选择学校');
                    }
                }, 500);
            }, 300);
            
            return 1;
        }
    }
    
    // 方法3: 通过部分ID匹配
    const schoolElements = document.querySelectorAll('[id*="school"]');
    for (const element of schoolElements) {
        const input = element.querySelector('input');
        if (input) {
            console.log('通过部分ID匹配找到学校输入框');
            input.value = value;
            triggerEvent(input, 'input');
            triggerEvent(input, 'change');
            return 1;
        }
        
        // 如果元素本身就是输入框
        if (element.tagName === 'INPUT') {
            console.log('元素本身就是学校输入框');
            element.value = value;
            triggerEvent(element, 'input');
            triggerEvent(element, 'change');
            return 1;
        }
    }
    
    console.log('未找到学校输入框');
    return 0;
}

// 专门处理学历下拉框
function fillEducationLevel(value) {
    if (!value) return 0;
    
    console.log('开始填充学历字段:', value);
    
    // 学历选项映射
    const educationOptions = {
        '博士': ['博士', '博士研究生', '博士生', '博士研究生学历', 'doctor', 'phd'],
        'MBA': ['MBA', '工商管理硕士', '工商管理', 'master of business administration'],
        '硕士': ['硕士', '硕士研究生', '硕士生', '硕士研究生学历', 'master'],
        '本科': ['本科', '大学本科', '本科生', '本科学历', '学士', 'bachelor'],
        '大专': ['大专', '专科', '大学专科', '专科学历', 'associate'],
        '高中': ['高中', '高级中学', '高中学历', 'high school'],
        '专职': ['专职', '中专', '中等专业学校', '中专职校', 'vocational'],
        '初中': ['初中', '初级中学', '初中学历', 'middle school'],
        '小学': ['小学', '小学学历', 'elementary school'],
        '其他': ['其他', '其它', 'other']
    };
    
    let filledCount = 0;
    
    // 方法1: 查找普通select元素
    const selectSelectors = [
        'select[id*="education"]',
        'select[name*="education"]',
        'select[id*="degree"]',
        'select[name*="degree"]',
        'select[id*="学历"]',
        'select[name*="学历"]'
    ];
    
    for (const selector of selectSelectors) {
        const select = document.querySelector(selector);
        if (select) {
            console.log('找到学历选择框:', selector);
            
            // 尝试直接设置值
            for (let i = 0; i < select.options.length; i++) {
                const option = select.options[i];
                const optionText = option.textContent.trim();
                
                // 检查选项文本是否匹配
                if (optionText === value || educationOptions[value]?.some(opt => optionText.includes(opt))) {
                    select.value = option.value;
                    triggerEvent(select, 'change');
                    triggerEvent(select, 'input');
                    filledCount++;
                    console.log('成功设置学历选项:', optionText);
                    return filledCount;
                }
            }
        }
    }
    
    // 方法2: 查找自定义下拉框（类似学校字段的处理）
    const customSelectors = [
        '.atsx-select[id*="education"]',
        '.atsx-select[name*="education"]',
        '.atsx-select[id*="degree"]',
        '.atsx-select[name*="degree"]',
        '.atsx-select[id*="学历"]',
        '.atsx-select[name*="学历"]',
        '[id*="education"].atsx-select',
        '[id*="degree"].atsx-select',
        '[id*="学历"].atsx-select'
    ];
    
    for (const selector of customSelectors) {
        const customSelect = document.querySelector(selector);
        if (customSelect) {
            console.log('找到自定义学历选择框:', selector);
            
            // 点击打开下拉列表
            customSelect.click();
            
            // 等待下拉列表打开
            setTimeout(() => {
                // 查找下拉选项
                const options = document.querySelectorAll('.atsx-select-item, .atsx-select-dropdown-menu-item');
                
                for (const option of options) {
                    const optionText = option.textContent.trim();
                    
                    // 检查选项文本是否匹配
                    if (optionText === value || educationOptions[value]?.some(opt => optionText.includes(opt))) {
                        option.click();
                        filledCount++;
                        console.log('点击学历选项:', optionText);
                        return filledCount;
                    }
                }
                
                // 如果没有找到完全匹配的选项，尝试部分匹配
                if (filledCount === 0) {
                    for (const option of options) {
                        const optionText = option.textContent.trim();
                        
                        // 检查选项文本是否部分匹配
                        if (educationOptions[value]?.some(opt => optionText.includes(opt))) {
                            option.click();
                            filledCount++;
                            console.log('点击部分匹配的学历选项:', optionText);
                            return filledCount;
                        }
                    }
                }
            }, 300);
            
            if (filledCount > 0) return filledCount;
        }
    }
    
    // 方法3: 通过输入框模拟（某些下拉框实际上是输入框）
    const inputSelectors = [
        'input[id*="education"]',
        'input[name*="education"]',
        'input[id*="degree"]',
        'input[name*="degree"]',
        'input[id*="学历"]',
        'input[name*="学历"]'
    ];
    
    for (const selector of inputSelectors) {
        const input = document.querySelector(selector);
        if (input) {
            console.log('找到学历输入框:', selector);
            
            input.value = value;
            triggerEvent(input, 'input');
            triggerEvent(input, 'change');
            filledCount++;
            console.log('直接设置学历输入框值:', value);
            return filledCount;
        }
    }
    
    console.log('未找到学历字段');
    return filledCount;
}

// 专门处理毕业时间 - 修复：支持YYYY-MM格式和起止时间
function fillGraduationDate(graduationDate) {
    if (!graduationDate) return 0;
    
    console.log('开始填充毕业时间:', graduationDate);
    
    // 将存储的格式转换为YYYY-MM格式
    let formattedDate = graduationDate;
    if (graduationDate.includes('.')) {
        formattedDate = graduationDate.replace(/\./g, '-');
    }
    
    // 根据你的简历，为不同学历设置不同的起止时间
    const educationPeriods = {
        '硕士': {
            start: '2024-09',
            end: formattedDate
        },
        '本科': {
            start: '2020-09',
            end: '2024-06'
        }
    };
    
    let filledCount = 0;
    
    // 查找开始时间字段
    const startSelectors = [
        'input[id*="start"]',
        'input[name*="start"]',
        'input[id*="begin"]',
        'input[name*="begin"]',
        'input[id*="开始"]',
        'input[name*="开始"]',
        'input[placeholder*="开始时间"]',
        'input[placeholder*="起始时间"]'
    ];
    
    // 查找结束时间字段
    const endSelectors = [
        'input[id*="end"]',
        'input[name*="end"]',
        'input[id*="finish"]',
        'input[name*="finish"]',
        'input[id*="结束"]',
        'input[name*="结束"]',
        'input[id*="graduation"]',
        'input[name*="graduation"]',
        'input[placeholder*="结束时间"]',
        'input[placeholder*="毕业时间"]'
    ];
    
    // 尝试填充开始时间
    for (const selector of startSelectors) {
        const element = document.querySelector(selector);
        if (element) {
            // 根据学历确定开始时间
            let startDate = '2020-09'; // 默认本科开始时间
            
            // 如果检测到硕士学历，使用硕士开始时间
            const educationLevelElement = document.querySelector('select[id*="education"], select[name*="education"]');
            if (educationLevelElement) {
                const selectedOption = educationLevelElement.options[educationLevelElement.selectedIndex];
                if (selectedOption && selectedOption.text.includes('硕士')) {
                    startDate = '2024-09';
                }
            }
            
            element.value = startDate;
            triggerEvent(element, 'input');
            triggerEvent(element, 'change');
            filledCount++;
            console.log('填充开始时间:', startDate);
            break;
        }
    }
    
    // 尝试填充结束时间
    for (const selector of endSelectors) {
        const element = document.querySelector(selector);
        if (element) {
            element.value = formattedDate;
            triggerEvent(element, 'input');
            triggerEvent(element, 'change');
            filledCount++;
            console.log('填充结束时间:', formattedDate);
            break;
        }
    }
    
    // 如果找不到分开的起止时间字段，尝试找单个毕业时间字段
    if (filledCount === 0) {
        const singleDateSelectors = [
            'input[id*="graduation"]',
            'input[name*="graduation"]',
            'input[id*="毕业"]',
            'input[name*="毕业"]',
            'input[placeholder*="毕业时间"]'
        ];
        
        for (const selector of singleDateSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                element.value = formattedDate;
                triggerEvent(element, 'input');
                triggerEvent(element, 'change');
                filledCount++;
                console.log('填充单个毕业时间:', formattedDate);
                break;
            }
        }
    }
    
    return filledCount;
}

// 特别处理复杂自我评价字段
function fillComplexSelfEvaluation(value) {
  let filledCount = 0;
  
  // 方法1: 直接通过包含"selfEvaluation"的ID查找
  const selfEvalElements = document.querySelectorAll('textarea[id*="selfEvaluation"]');
  selfEvalElements.forEach(element => {
    if (element && !element.value) {
      element.value = value;
      triggerEvent(element, 'input');
      filledCount++;
      console.log('通过ID部分匹配填充自我评价');
    }
  });
  
  // 方法2: 通过类名查找
  if (filledCount === 0) {
    const atsxInputs = document.querySelectorAll('textarea.atsx-input');
    atsxInputs.forEach(textarea => {
      const placeholder = textarea.placeholder || '';
      if ((placeholder.includes('请输入') || placeholder.includes('自我评价') || placeholder.includes('自我介绍')) && !textarea.value) {
        textarea.value = value;
        triggerEvent(textarea, 'input');
        filledCount++;
        console.log('通过类名和placeholder填充自我评价');
      }
    });
  }
  
  // 方法3: 通过data属性查找
  if (filledCount === 0) {
    const dataFieldElements = document.querySelectorAll('textarea[data-__field]');
    dataFieldElements.forEach(textarea => {
      if (!textarea.value) {
        textarea.value = value;
        triggerEvent(textarea, 'input');
        filledCount++;
        console.log('通过data属性填充自我评价');
      }
    });
  }
  
  return filledCount;
}

// 通过多种选择器尝试填充字段
function fillFieldByMultipleSelectors(selector, value) {
  const selectors = [
    `#${selector}`,
    `input[name="${selector}"]`,
    `textarea[name="${selector}"]`,
    `input[placeholder*="${selector}"]`,
    `textarea[placeholder*="${selector}"]`,
    `[data-field="${selector}"]`,
    `[label*="${selector}"]`,
    `[aria-label*="${selector}"]`,
    // 新增：处理包含特定字符串的ID
    `[id*="${selector}"]`,
    `[name*="${selector}"]`
  ];
  
  for (const sel of selectors) {
    const elements = document.querySelectorAll(sel);
    for (const element of elements) {
      if (element && element.type !== 'hidden' && !element.disabled && !element.value) {
        element.value = value;
        triggerEvent(element, 'input');
        triggerEvent(element, 'change');
        console.log(`填充字段: ${sel}, 值: ${value}`);
        return true;
      }
    }
  }
  
  return false;
}

// 填充文本区域
function fillTextAreas(data) {
  let filledCount = 0;
  const textareas = document.querySelectorAll('textarea');
  
  textareas.forEach(textarea => {
    const placeholder = textarea.placeholder || '';
    const label = textarea.closest('label')?.textContent || '';
    const id = textarea.id || '';
    const name = textarea.name || '';
    const className = textarea.className || '';
    
    // 检查各种可能的标识
    const fieldIdentifiers = [placeholder, label, id, name, className];
    const fieldText = fieldIdentifiers.join(' ').toLowerCase();
    
    // 根据字段内容决定填充什么数据
    if (fieldText.includes('实习') || fieldText.includes('internship') || fieldText.includes('workexperience')) {
      if (data.internship && !textarea.value) {
        textarea.value = data.internship;
        triggerEvent(textarea, 'input');
        filledCount++;
      }
    } else if (fieldText.includes('项目') || fieldText.includes('project')) {
      if (data.projects && !textarea.value) {
        textarea.value = data.projects;
        triggerEvent(textarea, 'input');
        filledCount++;
      }
    } else if (fieldText.includes('技能') || fieldText.includes('skill')) {
      if (data.skills && !textarea.value) {
        textarea.value = data.skills;
        triggerEvent(textarea, 'input');
        filledCount++;
      }
    } else if (fieldText.includes('自我') || fieldText.includes('自我介绍') || fieldText.includes('about') || fieldText.includes('personal')) {
      if (data.selfEvaluation && !textarea.value) {
        textarea.value = data.selfEvaluation;
        triggerEvent(textarea, 'input');
        filledCount++;
      }
    } else if (fieldText.includes('教育') || fieldText.includes('education')) {
      if (data.educationDetail && !textarea.value) {
        textarea.value = data.educationDetail;
        triggerEvent(textarea, 'input');
        filledCount++;
      }
    }
  });
  
  return filledCount;
}

// 触发事件
function triggerEvent(element, eventName) {
  const event = new Event(eventName, { bubbles: true });
  element.dispatchEvent(event);
}

// 页面加载时检测是否启用自动填充
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    // 延迟执行，确保页面完全加载
    setTimeout(autoDetectForm, 1000);
  });
} else {
  setTimeout(autoDetectForm, 1000);
}