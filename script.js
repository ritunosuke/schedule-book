document.addEventListener('DOMContentLoaded', async function() {
    // --- 要素の取得 ---
    const calendarGrid = document.getElementById('calendar-grid');
    const monthYear = document.getElementById('month-year');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const todayBtn = document.getElementById('today-btn');
    const clock = document.getElementById('clock');
    const eventDetailsView = document.getElementById('event-details-view'); // PC用
    const diaryButtonContainer = document.getElementById('diary-button-container'); // PC用
    const modal = document.getElementById('event-modal');
    const closeModalBtn = document.querySelector('.close-button');
    const saveEventBtn = document.getElementById('save-event');
    const deleteEventBtn = document.getElementById('delete-event');
    const shareEventBtn = document.getElementById('share-event');
    const eventDateInput = document.getElementById('event-date');
    const eventTitleInput = document.getElementById('event-title');
    const eventStartTimeInput = document.getElementById('event-start-time');
    const eventEndTimeInput = document.getElementById('event-end-time');
    const eventDescriptionInput = document.getElementById('event-description');
    const eventImageInput = document.getElementById('event-image');
    const imagePreview = document.getElementById('image-preview');
    const eventColorInput = document.getElementById('event-color');
    const modalTitle = document.getElementById('modal-title');
    const calendarWrapper = document.querySelector('.calendar-wrapper');
    const colorPaletteContainer = document.getElementById('color-palette-container');
    const calendarContainer = document.querySelector('.container');
    const diaryModal = document.getElementById('diary-modal');
    const closeDiaryModalBtn = diaryModal.querySelector('.close-button');
    const saveDiaryBtn = document.getElementById('save-diary');
    const deleteDiaryBtn = document.getElementById('delete-diary');
    const diaryDateInput = document.getElementById('diary-date');
    const diaryTextInput = document.getElementById('diary-text');
    // Mobile Panel elements
    const mobileDetailsPanel = document.getElementById('mobile-details-panel');
    const panelHandle = document.getElementById('panel-handle');
    const panelContent = document.getElementById('panel-content');
    const mobilePanelDate = document.getElementById('mobile-panel-date');
    const mobilePanelEvents = document.getElementById('mobile-panel-events');
    const mobilePanelDiary = document.getElementById('mobile-panel-diary');
    const mobilePanelPhotos = document.getElementById('mobile-panel-photos');
    const mobilePanelButtons = document.getElementById('mobile-panel-buttons');

    // --- 変数定義 ---
    let currentDate = new Date();
    let events = JSON.parse(localStorage.getItem('events')) || {};
    let diaries = JSON.parse(localStorage.getItem('diaries')) || {};
    let selectedDate = null;
    let currentEditingEventId = null;

    const backgroundColors = [
        "rgb(210, 210, 210)", "rgb(255, 239, 220)", "rgb(204, 255, 204)",
        "rgb(175, 238, 238)", "rgb(230, 230, 250)", "rgb(255, 228, 225)",
        "rgb(255, 253, 208)"
    ];

    // --- IndexedDB ---
    let db;
    const DB_NAME = 'ScheduleDB';
    const STORE_NAME = 'photos';
    async function initDB() { /* ... (変更なし) ... */
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME);
                }
            };
            request.onsuccess = (event) => {
                db = event.target.result;
                console.log("IndexedDB initialized");
                resolve(db);
            };
            request.onerror = (event) => {
                console.error("IndexedDB error:", event.target.errorCode);
                reject(event.target.errorCode);
            };
        });
     }
    async function savePhoto(id, photoData) { /* ... (変更なし) ... */
        return new Promise((resolve, reject) => {
            if (!db) return reject("DB not initialized");
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put(photoData, id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (event) => reject(event.target.error);
        });
     }
    async function getPhoto(id) { /* ... (変更なし) ... */
        return new Promise((resolve, reject) => {
            if (!db) return reject("DB not initialized");
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (event) => reject(event.target.error);
        });
     }
    async function deletePhoto(id) { /* ... (変更なし) ... */
        return new Promise((resolve, reject) => {
            if (!db) return reject("DB not initialized");
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = (event) => reject(event.target.error);
        });
     }

    // --- 関数定義 ---
    function updateClock() { /* ... (変更なし) ... */
        const now = new Date();
        clock.textContent = now.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
     }
    async function fetchHolidays(year) { /* ... (変更なし) ... */
        try {
            const response = await fetch(`https://holidays-jp.github.io/api/v1/${year}/date.json`);
            if (!response.ok) return {};
            return await response.json();
        } catch (error) {
            console.error("祝日の取得に失敗:", error);
            return {};
        }
     }

    // 日付選択時のメイン処理 (PC/スマホ分岐)
    async function displayEventDetails(date) {
        selectedDate = date;
        if (window.innerWidth <= 800) {
            await populateMobilePanel(date);
            openMobilePanel();
        } else {
            await populateSidebar(date);
        }
        document.querySelectorAll('.day.selected').forEach(d => d.classList.remove('selected'));
        const dayCell = document.querySelector(`.day[data-date="${date}"]`);
        if (dayCell) dayCell.classList.add('selected');
    }

    // PC用サイドバーの内容生成
    async function populateSidebar(date) {
        eventDetailsView.innerHTML = '';
        diaryButtonContainer.innerHTML = '';
        const [year, month, day] = date.split('-');
        const fragment = document.createDocumentFragment();
        const dateHeader = document.createElement('div');
        dateHeader.className = 'details-header';
        dateHeader.textContent = `${Number(month)}月${Number(day)}日`;
        fragment.appendChild(dateHeader);
        const eventsForDate = events[date] || [];
        if (eventsForDate.length > 0) {
            const eventList = document.createElement('ul');
            eventList.className = 'sidebar-event-list';
            eventsForDate.forEach(event => {
                const eventItem = document.createElement('li');
                eventItem.className = 'sidebar-event-item';
                eventItem.textContent = `${event.startTime || '終日'}: ${event.title}`;
                eventItem.addEventListener('click', () => openModal(date, event));
                eventList.appendChild(eventItem);
            });
            fragment.appendChild(eventList);
        } else {
            const noEventsEl = document.createElement('p');
            noEventsEl.className = 'no-events';
            noEventsEl.textContent = '予定はありません';
            fragment.appendChild(noEventsEl);
         }
        const addBtn = document.createElement('button');
        addBtn.className = 'add-event-btn';
        addBtn.textContent = '+ 予定を追加';
        addBtn.addEventListener('click', () => openModal(date));
        fragment.appendChild(addBtn);
        const diaryText = diaries[date] || "";
        const diaryContainer = document.createElement('div');
        diaryContainer.className = 'sidebar-diary';
        if (diaryText) {
            diaryContainer.textContent = diaryText;
        } else {
            const diaryPlaceholder = document.createElement('p');
            diaryPlaceholder.className = 'sidebar-diary-placeholder';
            diaryPlaceholder.textContent = '日記はまだありません。';
            diaryContainer.appendChild(diaryPlaceholder);
         }
        fragment.appendChild(diaryContainer);
        const photosForDate = eventsForDate.filter(event => event.hasImage);
        if (photosForDate.length > 0) {
             const galleryContainer = document.createElement('div');
             galleryContainer.className = 'sidebar-photo-gallery';
             const galleryHeader = document.createElement('h4');
             galleryHeader.textContent = '写真一覧';
             galleryContainer.appendChild(galleryHeader);
             const imagesContainer = document.createElement('div');
             imagesContainer.className = 'sidebar-photo-gallery-images';
             for (const event of photosForDate) {
                 const imageData = await getPhoto(event.id);
                 if (imageData) {
                     const img = document.createElement('img');
                     img.src = imageData;
                     img.alt = event.title;
                     img.addEventListener('click', () => openModal(date, event));
                     imagesContainer.appendChild(img);
                 }
             }
             galleryContainer.appendChild(imagesContainer);
             fragment.appendChild(galleryContainer);
         }
        eventDetailsView.appendChild(fragment);
        const addDiaryBtn = document.createElement('button');
        addDiaryBtn.className = 'add-diary-btn';
        addDiaryBtn.textContent = '日記を編集する';
        addDiaryBtn.addEventListener('click', () => openDiaryModal(date));
        diaryButtonContainer.appendChild(addDiaryBtn);
    }

    // スマホ用パネルの内容生成
    async function populateMobilePanel(date) {
        mobilePanelDate.textContent = '';
        mobilePanelEvents.innerHTML = '';
        mobilePanelDiary.innerHTML = '';
        mobilePanelPhotos.innerHTML = '';
        mobilePanelButtons.innerHTML = '';
        const [year, month, day] = date.split('-');
        mobilePanelDate.textContent = `${Number(month)}月${Number(day)}日`;
        const eventsForDate = events[date] || [];
        if (eventsForDate.length > 0) {
            const eventList = document.createElement('ul');
            eventList.className = 'sidebar-event-list';
            eventsForDate.forEach(event => {
                const eventItem = document.createElement('li');
                eventItem.className = 'sidebar-event-item';
                eventItem.textContent = `${event.startTime || '終日'}: ${event.title}`;
                eventItem.addEventListener('click', () => openModal(date, event));
                eventList.appendChild(eventItem);
            });
            mobilePanelEvents.appendChild(eventList);
        } else {
            const noEventsEl = document.createElement('p');
            noEventsEl.className = 'no-events';
            noEventsEl.textContent = '予定はありません';
            mobilePanelEvents.appendChild(noEventsEl);
        }
        const diaryText = diaries[date] || "";
        const diaryContainer = document.createElement('div');
        diaryContainer.className = 'sidebar-diary';
        if (diaryText) {
            diaryContainer.textContent = diaryText;
        } else {
            const diaryPlaceholder = document.createElement('p');
            diaryPlaceholder.className = 'sidebar-diary-placeholder';
            diaryPlaceholder.textContent = '日記はまだありません。';
            diaryContainer.appendChild(diaryPlaceholder);
        }
        mobilePanelDiary.appendChild(diaryContainer);
        const photosForDate = eventsForDate.filter(event => event.hasImage);
        if (photosForDate.length > 0) {
            const galleryContainer = document.createElement('div');
            galleryContainer.className = 'sidebar-photo-gallery';
            const galleryHeader = document.createElement('h4');
            galleryHeader.textContent = '写真一覧';
            galleryContainer.appendChild(galleryHeader);
            const imagesContainer = document.createElement('div');
            imagesContainer.className = 'sidebar-photo-gallery-images';
            for (const event of photosForDate) {
                const imageData = await getPhoto(event.id);
                if (imageData) {
                    const img = document.createElement('img');
                    img.src = imageData;
                    img.alt = event.title;
                    img.addEventListener('click', () => openModal(date, event));
                    imagesContainer.appendChild(img);
                }
            }
            galleryContainer.appendChild(imagesContainer);
            mobilePanelPhotos.appendChild(galleryContainer);
        }
        const addEventBtnMobile = document.createElement('button');
        addEventBtnMobile.className = 'add-event-btn';
        addEventBtnMobile.textContent = '+ 予定を追加';
        addEventBtnMobile.addEventListener('click', () => openModal(date));
        mobilePanelButtons.appendChild(addEventBtnMobile);
        const addDiaryBtnMobile = document.createElement('button');
        addDiaryBtnMobile.className = 'add-diary-btn';
        addDiaryBtnMobile.textContent = '日記を編集する';
        addDiaryBtnMobile.addEventListener('click', () => openDiaryModal(date));
        mobilePanelButtons.appendChild(addDiaryBtnMobile);
    }

    // カレンダー生成
    async function generateCalendar(date) { /* ... (変更なし) ... */
        calendarGrid.innerHTML = `<div class="day-name">日</div><div class="day-name">月</div><div class="day-name">火</div><div class="day-name">水</div><div class="day-name">木</div><div class="day-name">金</div><div class="day-name">土</div>`;
        const year = date.getFullYear();
        const month = date.getMonth();
        monthYear.textContent = `${year}年 ${month + 1}月`;
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const holidays = await fetchHolidays(year);
        for (let i = 0; i < firstDay; i++) {
            calendarGrid.appendChild(document.createElement('div'));
        }
        const cellContentPromises = [];
        const today = new Date();
        for (let i = 1; i <= daysInMonth; i++) {
            const fullDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const dayNum = i;
            const cellPromise = (async () => {
                const dayCell = document.createElement('div');
                dayCell.classList.add('day');
                dayCell.dataset.date = fullDate;
                const dayNumber = document.createElement('span');
                dayNumber.textContent = dayNum;
                dayCell.appendChild(dayNumber);
                if (holidays[fullDate]) {
                    dayNumber.classList.add('holiday');
                    const holidayName = document.createElement('div');
                    holidayName.textContent = holidays[fullDate];
                    holidayName.classList.add('holiday');
                    holidayName.style.fontSize = '0.7em';
                    dayCell.appendChild(holidayName);
                }
                if (year === today.getFullYear() && month === today.getMonth() && dayNum === today.getDate()) {
                    dayCell.classList.add('today');
                }
                if (fullDate === selectedDate) {
                    dayCell.classList.add('selected');
                }
                const eventsForDay = events[fullDate];
                if (eventsForDay) {
                    const photoEvent = eventsForDay.find(event => event.hasImage);
                    if (photoEvent) {
                        const photoContainer = document.createElement('div');
                        photoContainer.className = 'calendar-day-photo-container';
                        try {
                            const imageData = await getPhoto(photoEvent.id);
                            if (imageData) {
                                const img = document.createElement('img');
                                img.className = 'calendar-day-photo';
                                img.src = imageData;
                                photoContainer.appendChild(img);
                            }
                        } catch (err) {
                            console.error(`Failed to load photo for ${fullDate}:`, err);
                        }
                        dayCell.appendChild(photoContainer);
                    } else {
                        const eventList = document.createElement('ul');
                        eventList.classList.add('event-list');
                        eventsForDay.forEach(event => {
                            const eventItem = document.createElement('li');
                            eventItem.textContent = event.title;
                            eventItem.style.backgroundColor = event.color;
                            eventItem.style.color = '#fff';
                            eventItem.classList.add('event-item');
                            eventList.appendChild(eventItem);
                        });
                        dayCell.appendChild(eventList);
                    }
                }
                dayCell.addEventListener('click', () => displayEventDetails(fullDate)); // スマホ・PC共通
                return dayCell;
            })();
            cellContentPromises.push(cellPromise);
        }
        const cells = await Promise.all(cellContentPromises);
        cells.forEach(cell => {
            calendarGrid.appendChild(cell);
        });
        // 初期表示 (今日の日付を選択)
        if (!selectedDate && date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth()) {
            const todayFullDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            // 画面幅に応じて初期表示の処理を呼び出す
            if (window.innerWidth <= 800) {
                 await displayEventDetails(todayFullDate); // displayEventDetailsがパネルを開く
            } else {
                 await populateSidebar(todayFullDate); // 直接サイドバーを更新
                 // PCの場合、初期選択状態をカレンダーに反映
                 const todayCell = document.querySelector(`.day[data-date="${todayFullDate}"]`);
                 if(todayCell) todayCell.classList.add('selected');
                 selectedDate = todayFullDate;
            }
        }
     }
    async function openModal(date, event = null) { /* ... (変更なし) ... */
        modal.style.display = 'flex';
        eventDateInput.value = date;
        imagePreview.innerHTML = '';
        if (event) {
            modalTitle.textContent = "予定の編集";
            currentEditingEventId = event.id;
            eventTitleInput.value = event.title;
            eventStartTimeInput.value = event.startTime;
            eventEndTimeInput.value = event.endTime;
            eventDescriptionInput.value = event.description;
            eventColorInput.value = event.color;
            if (event.hasImage) {
                const imageData = await getPhoto(event.id);
                if (imageData) {
                    const img = document.createElement('img');
                    img.src = imageData;
                    imagePreview.appendChild(img);
                }
            }
            deleteEventBtn.classList.remove('hidden');
            shareEventBtn.classList.remove('hidden');
        } else {
            modalTitle.textContent = "予定の作成";
            currentEditingEventId = null;
            eventTitleInput.value = '';
            eventStartTimeInput.value = '';
            eventEndTimeInput.value = '';
            eventDescriptionInput.value = '';
            eventImageInput.value = '';
            eventColorInput.value = '#333333';
            deleteEventBtn.classList.add('hidden');
            shareEventBtn.classList.add('hidden');
        }
     }
    function closeModal() { /* ... (変更なし) ... */
        modal.style.display = 'none';
     }
    function openDiaryModal(date) { /* ... (変更なし) ... */
        diaryModal.style.display = 'flex';
        diaryDateInput.value = date;
        const currentDiary = diaries[date] || "";
        diaryTextInput.value = currentDiary;
        if (currentDiary) {
            deleteDiaryBtn.classList.remove('hidden');
        } else {
            deleteDiaryBtn.classList.add('hidden');
        }
     }
    function closeDiaryModal() { /* ... (変更なし) ... */
        diaryModal.style.display = 'none';
     }
    // モバイルパネル開閉
    function openMobilePanel() {
        mobileDetailsPanel.classList.add('visible');
     }
    function closeMobilePanel() {
        mobileDetailsPanel.classList.remove('visible');
     }

    // --- イベントリスナーの設定 ---
    saveEventBtn.addEventListener('click', async () => { /* ... (変更なし) ... */
        const date = eventDateInput.value;
        const eventId = currentEditingEventId || Date.now();
        const newEvent = { id: eventId, title: eventTitleInput.value, startTime: eventStartTimeInput.value, endTime: eventEndTimeInput.value, description: eventDescriptionInput.value, color: eventColorInput.value, hasImage: false };
        if (!newEvent.title) return alert("タイトルを入力してください。");
        const imgElement = imagePreview.querySelector('img');
        if (imgElement) {
            try {
                await savePhoto(eventId, imgElement.src);
                newEvent.hasImage = true;
            } catch (error) {
                console.error("Failed to save photo to IndexedDB:", error);
                alert("写真の保存に失敗しました。");
                return;
            }
        } else {
            if (currentEditingEventId) {
                await deletePhoto(currentEditingEventId);
            }
        }
        if (!events[date]) events[date] = [];
        if (currentEditingEventId) {
            events[date] = events[date].map(e => e.id === currentEditingEventId ? newEvent : e);
        } else {
            events[date].push(newEvent);
        }
        events[date].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
        localStorage.setItem('events', JSON.stringify(events));
        closeModal();
        await generateCalendar(currentDate); // カレンダー更新
        await displayEventDetails(date);    // サイドバー/パネル更新
     });
    deleteEventBtn.addEventListener('click', async () => { /* ... (変更なし) ... */
        if (!confirm("本当にこの予定を削除しますか？")) return;
        const date = eventDateInput.value;
        const eventId = currentEditingEventId;
        events[date] = events[date].filter(event => event.id !== eventId);
        if (events[date].length === 0) delete events[date];
        localStorage.setItem('events', JSON.stringify(events));
        try {
            await deletePhoto(eventId);
        } catch (error) {
            console.error("Failed to delete photo from IndexedDB:", error);
        }
        closeModal();
        await generateCalendar(currentDate);
        await displayEventDetails(date);
     });
    shareEventBtn.addEventListener('click', () => { /* ... (変更なし) ... */
        const date = eventDateInput.value;
        const event = events[date].find(e => e.id === currentEditingEventId);
        if (!event) return;
        const shareText = `予定: ${event.title}\n日時: ${date} ${event.startTime} - ${event.endTime}\n詳細: ${event.description}`;
        if (navigator.share) {
            navigator.share({ title: `予定: ${event.title}`, text: shareText }).catch(console.error);
        } else {
            navigator.clipboard.writeText(shareText).then(() => alert("予定をクリップボードにコピーしました。"));
        }
     });

    closeModalBtn.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
        if (e.target === diaryModal) closeDiaryModal();
        if (e.target === mobileDetailsPanel) closeMobilePanel();
     });
    eventImageInput.addEventListener('change', (e) => { /* ... (変更なし) ... */
        imagePreview.innerHTML = '';
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = document.createElement('img');
                img.src = event.target.result;
                imagePreview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
     });
    prevMonthBtn.addEventListener('click', () => { /* ... (変更なし) ... */
        closeMobilePanel(); // 月移動時にパネルを閉じる
        currentDate.setMonth(currentDate.getMonth() - 1);
        generateCalendar(currentDate);
     });
    nextMonthBtn.addEventListener('click', () => { /* ... (変更なし) ... */
        closeMobilePanel(); // 月移動時にパネルを閉じる
        currentDate.setMonth(currentDate.getMonth() + 1);
        generateCalendar(currentDate);
     });
    todayBtn.addEventListener('click', async () => { /* ... (変更なし) ... */
        closeMobilePanel(); // 今日へ移動時にパネルを閉じる
        currentDate = new Date();
        const today = new Date();
        const todayFullDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        await generateCalendar(currentDate);
        await displayEventDetails(todayFullDate);
     });
    saveDiaryBtn.addEventListener('click', async () => { /* ... (変更なし) ... */
        const date = diaryDateInput.value;
        const text = diaryTextInput.value;
        if (text) {
            diaries[date] = text;
        } else {
            delete diaries[date];
        }
        localStorage.setItem('diaries', JSON.stringify(diaries));
        closeDiaryModal();
        await displayEventDetails(date);
     });
    deleteDiaryBtn.addEventListener('click', async () => { /* ... (変更なし) ... */
        if (!confirm("本当にこの日の日記を削除しますか？")) return;
        const date = diaryDateInput.value;
        delete diaries[date];
        localStorage.setItem('diaries', JSON.stringify(diaries));
        closeDiaryModal();
        await displayEventDetails(date);
     });
    closeDiaryModalBtn.addEventListener('click', closeDiaryModal);
    panelHandle.addEventListener('click', closeMobilePanel); // パネルハンドル

    // --- 初期化処理 ---
    async function initializeApp() {
        try {
            await initDB();
        } catch (error) {
            console.error("DB initialization failed:", error);
            alert("データベースの起動に失敗しました。アプリが正常に動作しない可能性があります。");
        }
        const savedBgColor = localStorage.getItem('backgroundColor');
        colorPaletteContainer.innerHTML = '';
        backgroundColors.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;
            swatch.dataset.color = color;
            if (color === savedBgColor) {
                swatch.classList.add('selected');
            }
            swatch.addEventListener('click', () => {
                const newColor = swatch.dataset.color;
                calendarWrapper.style.backgroundColor = newColor;
                calendarContainer.style.backgroundColor = newColor;
                localStorage.setItem('backgroundColor', newColor);
                document.querySelectorAll('.color-swatch.selected').forEach(s => s.classList.remove('selected'));
                swatch.classList.add('selected');
            });
            colorPaletteContainer.appendChild(swatch);
        });
        if (savedBgColor) {
            calendarWrapper.style.backgroundColor = savedBgColor;
            calendarContainer.style.backgroundColor = savedBgColor;
        }
        setInterval(updateClock, 1000);
        updateClock();
        await generateCalendar(currentDate); // 初期カレンダー生成
    }
    initializeApp();
});