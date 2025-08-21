let tabCount = 0
const tabsEl = document.getElementById('tabs')
const newTabBtn = document.getElementById('new-tab')
let sessions = []

// 세션 저장/로드
function saveSessions(){ localStorage.setItem('sessions', JSON.stringify(sessions)) }
function loadSessions(){ 
  const data = localStorage.getItem('sessions')
  return data ? JSON.parse(data) : []
}

// 탭 활성화
function activateTab(tabBtn){ 
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'))
  tabBtn.classList.add('active')
  window.electronAPI.showTab(tabBtn.dataset.partition)
}

// 탭 생성 함수
async function createTab(partition=null, title=null, restore=false){
  tabCount++
  const tabTitle = title || `Session ${tabCount}`
  
  // 1️⃣ DOM 탭 버튼 먼저 생성
  const tabBtn = document.createElement('div')
  tabBtn.className='tab'
  tabBtn.innerHTML=`${tabTitle} <span>×</span>`
  tabBtn.dataset.partition = '' // BrowserView 생성 후 업데이트
  tabBtn.setAttribute('draggable', true)
  tabsEl.insertBefore(tabBtn,newTabBtn)

  // 2️⃣ 탭 클릭 이벤트
  tabBtn.addEventListener('click', e=>{
    if(e.target.tagName==='SPAN'){
      window.electronAPI.closeTab(tabBtn.dataset.partition)
      tabBtn.remove()
      sessions = sessions.filter(s=>s.partition!==tabBtn.dataset.partition)
      saveSessions()
      const firstTab = tabsEl.querySelector('.tab')
      if(firstTab) activateTab(firstTab)
      return
    }
    activateTab(tabBtn)
  })

  // 3️⃣ 이름 수정 이벤트
  tabBtn.addEventListener('dblclick', e => {
    if(tabBtn.querySelector('input')) return
    const currentName = tabBtn.textContent.replace(' ×','')
    const input = document.createElement('input')
    input.type = 'text'
    input.value = currentName
    input.className = 'tab-input'
    tabBtn.textContent = ''
    tabBtn.appendChild(input)
    input.focus()
    input.select()

    function saveName() {
      const newName = input.value.trim() || currentName
      tabBtn.innerHTML = `${newName} <span>×</span>`
      const s = sessions.find(s => s.partition === tabBtn.dataset.partition)
      if(s) s.title = newName
      saveSessions()
    }

    input.addEventListener('blur', saveName)
    input.addEventListener('keydown', ev => {
      if(ev.key==='Enter' || ev.key==='Escape') saveName()
    })
  })

  // 4️⃣ 드래그&드롭 이벤트
  tabBtn.addEventListener('dragstart', e => {
    e.dataTransfer.setData('text/plain', tabBtn.dataset.partition)
    e.dataTransfer.effectAllowed = 'move'
  })
  tabBtn.addEventListener('dragover', e => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  })
  tabBtn.addEventListener('drop', e => {
    e.preventDefault()
    const draggedPartition = e.dataTransfer.getData('text/plain')
    if(draggedPartition === tabBtn.dataset.partition) return

    const draggedIndex = sessions.findIndex(s => s.partition === draggedPartition)
    const targetIndex = sessions.findIndex(s => s.partition === tabBtn.dataset.partition)
    if(draggedIndex === -1 || targetIndex === -1) return

    const draggedTab = tabsEl.querySelector(`.tab[data-partition='${draggedPartition}']`)
    if(draggedIndex < targetIndex){
      tabsEl.insertBefore(draggedTab, tabBtn.nextSibling)
    } else {
      tabsEl.insertBefore(draggedTab, tabBtn)
    }

    const [moved] = sessions.splice(draggedIndex,1)
    sessions.splice(targetIndex,0,moved)
    saveSessions()
  })

  // 5️⃣ BrowserView 생성 후 partition 연결
  const realPartition = await window.electronAPI.createTab(partition)
  tabBtn.dataset.partition = realPartition

  // 6️⃣ 세션 배열 업데이트 (restore 여부와 상관없이 partition 연결)
  if(!sessions.some(s => s.partition === realPartition)){
    sessions.push({title: tabTitle, partition: realPartition})
    saveSessions()
  }

  // 7️⃣ 자동 활성화
  setTimeout(()=>activateTab(tabBtn),50)
}

// 새 탭 버튼
newTabBtn.addEventListener('click', ()=>createTab())

// DOMContentLoaded: 저장된 세션 복원
window.addEventListener('DOMContentLoaded', async ()=>{
  const saved = loadSessions()
  sessions = []
  // 기존 탭 제거 (newTabBtn 제외)
  document.querySelectorAll('.tab').forEach(t=>{
    if(t !== newTabBtn) t.remove()
  })
  if(saved.length>0){
    // 순서대로 restore
    for(const s of saved){
      await createTab(s.partition, s.title, true)
    }
  } else {
    setTimeout(()=>createTab(),100)
  }
})
