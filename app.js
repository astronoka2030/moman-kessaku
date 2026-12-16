const STORAGE_KEY = 'moman_masterpiece_user_state';

let userState = {};
let isSortByOwned = true; // デフォルト：所持上位ソートON
let selectedTiming = 'all';
let selectedRarity = 'all';

function initUserState() {
    allData.forEach(item => {
        userState[item.id] = { owned: false, star: 1 };
    });

    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            Object.keys(parsed).forEach(id => {
                if (userState[id]) {
                    userState[id] = parsed[id];
                }
            });
        }
    } catch (e) {
        console.error('LocalStorage error:', e);
    }
}

function saveUserState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch (e) {
        console.error('LocalStorage save error:', e);
    }
}

function calcEffectValue(item) {
    const st = userState[item.id];
    return item.baseVal + (st.star - 1) * item.addVal;
}

function render() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    // 1. フィルタリング
    let filtered = allData.filter(item => {
        const matchTiming = selectedTiming === 'all' || item.timingCategory === selectedTiming;
        const matchRarity = selectedRarity === 'all' || item.rarity === selectedRarity;
        const matchSearch = item.name.toLowerCase().includes(query) ||
                            item.effectTpl.toLowerCase().includes(query) ||
                            item.items.some(i => i.name.toLowerCase().includes(query)) ||
                            item.timingMain.toLowerCase().includes(query) ||
                            item.timingSub.toLowerCase().includes(query);

        return matchTiming && matchRarity && matchSearch;
    });

    // 2. ソート処理（所持上位ソートONの場合、チェック付きを上部に、かつ元の順番を保持）
    if (isSortByOwned) {
        filtered.sort((a, b) => {
            const aOwned = userState[a.id].owned ? 1 : 0;
            const bOwned = userState[b.id].owned ? 1 : 0;
            if (aOwned !== bOwned) {
                return bOwned - aOwned;
            }
            return allData.indexOf(a) - allData.indexOf(b);
        });
    }

    if (filtered.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="no-result">該当する組合せが見つかりませんでした</td></tr>';
        return;
    }

    filtered.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = `r-${item.rarity}`;

        const st = userState[item.id];
        const currentVal = calcEffectValue(item);

        const effectText = st.owned
            ? item.effectTpl.replace('{val}', `<span class="val-calculated">${currentVal}</span>`)
            : item.effectTpl.replace('{val}', item.baseVal);

        let timingMainText = item.timingMain;
        if (timingMainText.includes('{val}')) {
            const valFormatted = st.owned ? `<span class="val-calculated">${currentVal}</span>` : item.baseVal;
            timingMainText = timingMainText.replace('{val}', valFormatted);
        }

        const timingHtml = item.timingSub
            ? `<span class="nowrap">${timingMainText}</span><span class="sub-info">${item.timingSub}</span>`
            : `<span class="nowrap">${timingMainText}</span>`;

        const itemsHtml = item.items.map(i => `<span class="item-tag c-${i.color}">${i.name}</span>`).join(' / ');

        tr.innerHTML = `
            <td class="col-own">
                <div class="own-control">
                    <input type="checkbox" class="own-checkbox" data-id="${item.id}" ${st.owned ? 'checked' : ''}>
                    <input type="number" class="star-input" data-id="${item.id}" value="${st.star}" min="1" max="10">
                </div>
            </td>
            <td class="col-combo">${item.name}</td>
            <td class="effect-cell">${effectText}</td>
            <td class="col-timing">${timingHtml}</td>
            <td class="nowrap val-add">${item.starAdd}</td>
            <td class="nowrap val-max">${item.max}</td>
            <td>${itemsHtml}</td>
        `;

        tableBody.appendChild(tr);
    });

    document.querySelectorAll('.own-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const id = e.target.dataset.id;
            userState[id].owned = e.target.checked;
            saveUserState();
            render();
        });
    });

    document.querySelectorAll('.star-input').forEach(input => {
        input.addEventListener('change', (e) => {
            const id = e.target.dataset.id;
            let val = parseInt(e.target.value, 10);
            if (isNaN(val) || val < 1) val = 1;
            if (val > 10) val = 10;
            userState[id].star = val;
            saveUserState();
            render();
        });
    });
}

// ソート切り替えボタンイベント
const toggleSortBtn = document.getElementById('toggleSortBtn');
toggleSortBtn.addEventListener('click', () => {
    isSortByOwned = !isSortByOwned;
    if (isSortByOwned) {
        toggleSortBtn.textContent = '🔄 所持上位ソート: ON';
        toggleSortBtn.style.background = '#eff6ff';
    } else {
        toggleSortBtn.textContent = '🔄 所持上位ソート: OFF';
        toggleSortBtn.style.background = '#f1f5f9';
    }
    render();
});

// フィルターボタンイベント
document.querySelectorAll('#timingFilters .btn-filter').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('#timingFilters .btn-filter').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        selectedTiming = e.target.dataset.filter;
        render();
    });
});

document.querySelectorAll('#rarityFilters .btn-filter').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('#rarityFilters .btn-filter').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        selectedRarity = e.target.dataset.filter;
        render();
    });
});

document.getElementById('searchInput').addEventListener('input', render);

// リセットボタンイベント
document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('所持チェックと星の数をすべてリセットしますか？')) {
        allData.forEach(item => {
            userState[item.id] = { owned: false, star: 1 };
        });
        saveUserState();
        render();
    }
});

// 初期化＆描画
initUserState();
render();
