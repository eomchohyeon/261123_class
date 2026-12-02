// =========================================================
// 메뉴: Supabase의 menus 표에서 불러와 카드로 보여주기
// 메뉴 추가·수정은 sql/04_menu_management_examples.sql 참고
// =========================================================

// ----- 설정 -----
// Supabase 주소와 키는 supabase-client.js에 있어요
const MENUS_PER_PAGE = 12;   // 한 페이지에 보여줄 메뉴 수


// ----- 화면 요소 -----
const menuStatus = document.getElementById('menu-status');
const menuGrid = document.getElementById('menu-grid');
const menuPagination = document.getElementById('menu-pagination');
const cardTemplate = document.getElementById('menu-card-template');

const modal = document.getElementById('menu-modal');
const modalImage = document.getElementById('modal-image');
const modalName = document.getElementById('modal-name');
const modalDesc = document.getElementById('modal-desc');
const modalPrice = document.getElementById('modal-price');

let menus = [];       // 불러온 메뉴 전체
let currentPage = 1;  // 지금 보고 있는 페이지


// 6500 → "6,500"
function formatPrice(price) {
  return Number(price).toLocaleString('ko-KR');
}


// 1. Supabase에서 '보이기' 메뉴를 순서대로 불러오기
async function loadMenus() {
  const { data, error } = await db
    .from('menus')
    .select('id, name, description, price, image')
    .eq('is_visible', true)
    .order('sort_order')
    .order('id');

  if (error) {
    console.error('메뉴 불러오기 실패:', error.message);
    menuStatus.textContent = '메뉴를 불러오지 못했어요.';
    return;
  }

  menus = data;
  menuStatus.hidden = true;
  // 다시 불러올 때도 보던 페이지 유지 (메뉴가 줄어 페이지가 없어지면 마지막 페이지로)
  const totalPages = Math.max(1, Math.ceil(menus.length / MENUS_PER_PAGE));
  showPage(Math.min(currentPage, totalPages));
}


// 1-1. Supabase에서 메뉴가 바뀌면(추가·수정·삭제) 바로 다시 불러오기
db.channel('menus-changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'menus' }, function () {
    loadMenus();
  })
  .subscribe();

// 메뉴를 '숨김'으로 바꾸면 보안 규칙 때문에 알림이 안 와요.
// 그래서 다른 탭에 갔다가 돌아올 때도 한 번 새로 불러와요.
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') loadMenus();
});


// 2. 한 페이지(최대 12개) 카드 그리기
function showPage(page) {
  currentPage = page;
  const start = (page - 1) * MENUS_PER_PAGE;
  const pageMenus = menus.slice(start, start + MENUS_PER_PAGE);

  menuGrid.innerHTML = '';

  pageMenus.forEach(function (menu, index) {
    // 템플릿(카드 모양)을 복사해서 내용 채우기
    const item = cardTemplate.content.cloneNode(true);
    const card = item.querySelector('.menu-card');
    const img = item.querySelector('img');

    card.style.setProperty('--i', index);   // 차례로 올라오는 효과 순서
    if (menu.image) {
      img.src = menu.image;
      img.alt = menu.name;
    } else {
      img.remove();                          // 사진이 없으면 노란 칸만
    }
    item.querySelector('.menu-card-name').textContent = menu.name;
    item.querySelector('.menu-card-desc').textContent = menu.description || '';
    item.querySelector('.menu-card-price').textContent = formatPrice(menu.price);

    card.addEventListener('click', function () {
      openModal(menu);
    });

    menuGrid.appendChild(item);
  });

  showPagination();
}


// 3. 페이지 번호 버튼 (← 1 2 3 →). 메뉴가 12개 이하면 숨겨요
function showPagination() {
  const totalPages = Math.ceil(menus.length / MENUS_PER_PAGE);
  menuPagination.innerHTML = '';
  menuPagination.hidden = totalPages <= 1;
  if (totalPages <= 1) return;

  function addButton(label, page, ariaLabel) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-label', ariaLabel);
    button.disabled = page < 1 || page > totalPages;
    if (label === String(currentPage)) {
      button.classList.add('is-current');
      button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', function () {
      showPage(page);
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });
    menuPagination.appendChild(button);
  }

  addButton('←', currentPage - 1, '이전 페이지');
  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, page + '페이지');
  }
  addButton('→', currentPage + 1, '다음 페이지');
}


// 4. 설명 팝업 열기 / 닫기
function openModal(menu) {
  modalImage.src = menu.image || '';
  modalImage.alt = menu.name;
  modalImage.hidden = !menu.image;
  modalName.textContent = menu.name;
  modalDesc.textContent = menu.description || '';
  modalPrice.textContent = formatPrice(menu.price);
  modal.showModal();
}

// 닫기 버튼
document.getElementById('modal-close').addEventListener('click', function () {
  modal.close();
});

// 팝업 바깥(어두운 배경)을 누르면 닫기. Esc 키는 브라우저가 알아서 닫아줘요
modal.addEventListener('click', function (event) {
  if (event.target === modal) modal.close();
});


loadMenus();
