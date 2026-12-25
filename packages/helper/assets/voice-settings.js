const api = window.dshSkydive
let snapshot = null
let saving = false
let mediaRecorder = null
let recordTimer = null
let recordStream = null

const $ = (id) => document.getElementById(id)
const banner = $('banner')

function tell(message, isError = false) {
  banner.textContent = message
  banner.className = 'banner show' + (isError ? ' error' : '')
  clearTimeout(tell.timer)
  tell.timer = setTimeout(() => { banner.className = 'banner' }, isError ? 7000 : 2800)
}

function errText(error) {
  return error instanceof Error ? error.message : String(error)
}

function render() {
  const voice = snapshot.voice
  $('wake-words').value = (voice.wakeWords || []).join('\n')
  $('wake-state').textContent = `${(voice.wakeWords || []).length} 条唤醒词`
  $('report-enabled').checked = voice.reportEnabled === true
  $('report-state').textContent = voice.reportEnabled ? '开' : '关'
  $('voiceprint-enabled').checked = voice.voiceprintEnabled === true
  $('voiceprint-state').textContent = voice.voiceprintEnabled ? '开' : '关'

  const list = $('timbre-list')
  const select = $('active-timbre')
  list.replaceChildren()
  select.replaceChildren()
  const builtin = document.createElement('option')
  builtin.value = ''
  builtin.textContent = '默认本地音色（Matcha）'
  select.append(builtin)
  for (const model of voice.timbreModels || []) {
    const option = document.createElement('option')
    option.value = model.id
    option.textContent = model.name
    select.append(option)
    const li = document.createElement('li')
    li.className = voice.activeTimbreId === model.id ? 'active' : ''
    const copy = document.createElement('div')
    copy.style.flex = '1'
    copy.style.minWidth = '0'
    const name = document.createElement('div')
    name.className = 'name'
    name.textContent = model.name
    if (voice.activeTimbreId === model.id) {
      const tag = document.createElement('span')
      tag.className = 'tag'
      tag.textContent = '当前使用'
      name.append(tag)
    }
    const path = document.createElement('div')
    path.className = 'path'
    path.textContent = model.refAudioPath
    copy.append(name, path)
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = '移除'
    remove.addEventListener('click', () => void removeTimbre(model.id))
    li.append(copy, remove)
    list.append(li)
  }
  if ((voice.timbreModels || []).length === 0) {
    const empty = document.createElement('li')
    empty.className = 'muted'
    empty.textContent = '还没有加载本地音色。'
    list.append(empty)
  }
  select.value = voice.activeTimbreId || ''
}

async function saveVoice(patch, message = '已保存') {
  if (!snapshot || saving) return
  saving = true
  try {
    const reply = await api.saveVoiceSettings({ ...snapshot.voice, ...patch })
    snapshot = reply
    render()
    tell(message)
  } catch (error) {
    tell('保存失败：' + errText(error), true)
    try { snapshot = await api.getVoiceSettings(); render() } catch { /* keep the banner */ }
  } finally {
    saving = false
  }
}

async function refreshVoiceprintInfo() {
  try {
    const info = await api.getVoiceprintInfo()
    $('voiceprint-info').textContent = info.exists
      ? `已保存本人声纹样本（${Math.round(info.bytes / 1024)} KB）。本阶段只保存样本，尚未启用声纹识别。`
      : '还没有录入声纹样本。录入后样本只保存在本机。'
  } catch {
    $('voiceprint-info').textContent = '暂时无法读取本机声纹样本状态。'
  }
}

async function load() {
  try {
    snapshot = await api.getVoiceSettings()
    render()
    await refreshVoiceprintInfo()
  } catch (error) {
    tell('加载语音设置失败：' + errText(error), true)
  }
}

$('save-wake').addEventListener('click', async () => {
  const words = $('wake-words').value.split(/[\n,，;；]+/).map(s => s.trim()).filter(Boolean)
  const unique = [...new Set(words)].slice(0, 8)
  if (unique.some(word => word.length > 40)) { tell('每条唤醒词不能超过 40 字。', true); return }
  await saveVoice({ wakeWords: unique, wakeEnabled: unique.length > 0 }, '唤醒词已保存')
})
$('report-enabled').addEventListener('change', (event) => {
  const enabled = event.currentTarget.checked
  void saveVoice({ reportEnabled: enabled }, enabled ? '语音汇报已开启' : '语音汇报已关闭')
})
$('voiceprint-enabled').addEventListener('change', (event) => {
  const enabled = event.currentTarget.checked
  void saveVoice({ voiceprintEnabled: enabled }, enabled ? '声纹保护开关已开启（识别待接入）' : '声纹保护开关已关闭')
})
$('active-timbre').addEventListener('change', (event) => {
  const id = event.currentTarget.value
  void saveVoice({ activeTimbreId: id }, id ? '已切换对话音色' : '已切回默认音色')
})
$('use-default').addEventListener('click', () => void saveVoice({ activeTimbreId: '' }, '已切回默认音色'))
$('choose-audio').addEventListener('click', async () => {
  const path = await api.chooseVoiceAudio()
  if (typeof path === 'string' && path !== '') {
    $('timbre-audio').value = path
    if ($('timbre-name').value.trim() === '') {
      $('timbre-name').value = path.split(/[\\/]/).pop().replace(/\.[^.]+$/, '')
    }
  }
})
$('add-timbre').addEventListener('click', async () => {
  if (!snapshot) return
  const name = $('timbre-name').value.trim()
  const refAudioPath = $('timbre-audio').value.trim()
  if (!name || !refAudioPath) { tell('请先填写音色名称并选择参考音频。', true); return }
  const id = 'timbre-' + Date.now().toString(36)
  const model = {
    id, name, refAudioPath,
    promptText: $('timbre-text').value.trim(),
    promptLang: $('timbre-lang').value,
    apiUrl: $('timbre-api').value.trim() || 'http://127.0.0.1:9880/tts',
  }
  await saveVoice({ timbreModels: [...(snapshot.voice.timbreModels || []), model], activeTimbreId: id }, '音色已加载并用于对话')
  if (snapshot.voice.activeTimbreId === id) {
    $('timbre-name').value = ''
    $('timbre-audio').value = ''
    $('timbre-text').value = ''
    $('timbre-state').textContent = '已加载：' + name
  } else {
    $('timbre-state').textContent = '保存失败，请检查服务地址'
  }
})

async function removeTimbre(id) {
  if (!snapshot) return
  const models = (snapshot.voice.timbreModels || []).filter(model => model.id !== id)
  const activeTimbreId = snapshot.voice.activeTimbreId === id ? '' : snapshot.voice.activeTimbreId
  await saveVoice({ timbreModels: models, activeTimbreId }, '已移除音色')
}

$('voiceprint-record').addEventListener('click', async () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') return
  const button = $('voiceprint-record')
  const progress = $('voiceprint-progress')
  button.disabled = true
  try {
    recordStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const chunks = []
    mediaRecorder = new MediaRecorder(recordStream)
    mediaRecorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data) }
    mediaRecorder.onstop = async () => {
      clearInterval(recordTimer)
      recordTimer = null
      recordStream?.getTracks().forEach(track => track.stop())
      recordStream = null
      try {
        const blob = new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' })
        const bytes = new Uint8Array(await blob.arrayBuffer())
        const saved = await api.saveVoiceprintSample(bytes)
        if (!saved || saved.saved !== true) throw new Error('保存样本失败')
        if (snapshot) {
          const reply = await api.saveVoiceSettings({ ...snapshot.voice, voiceprintEnrolled: true })
          snapshot = reply
          render()
        }
        await refreshVoiceprintInfo()
        tell(`声纹样本已录入并保存（${saved.bytes} 字节）。本阶段只保存样本，识别待接入。`)
      } catch (error) {
        tell('声纹保存失败：' + errText(error), true)
      } finally {
        button.disabled = false
        progress.textContent = ''
      }
    }
    let remaining = 5
    progress.textContent = '录音中… 5 秒'
    mediaRecorder.start()
    recordTimer = setInterval(() => {
      remaining -= 1
      progress.textContent = remaining > 0 ? `录音中… ${remaining} 秒` : '正在保存…'
      if (remaining <= 0) {
        clearInterval(recordTimer)
        recordTimer = null
        if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop()
      }
    }, 1000)
  } catch (error) {
    button.disabled = false
    progress.textContent = ''
    recordStream?.getTracks().forEach(track => track.stop())
    tell('无法使用麦克风录音：' + errText(error), true)
  }
})
$('close').addEventListener('click', () => window.close())
void load()
