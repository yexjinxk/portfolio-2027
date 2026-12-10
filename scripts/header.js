// 이력서 PDF 경로 (예: 'files/resume.pdf')
// 비워두면 RESUME ↗ 와 Contact 의 '이력서 보기'는 href 없이 텍스트로만 표시
var resumePdfUrl = '';

// page 값은 각 페이지 <body data-page="..."> 와 같아야 함
var headerMenu = [
    { page: 'about',   label: 'ABOUT',   href: 'index.html' },
    { page: 'work',    label: 'WORK',    href: 'work.html' },
    { page: 'contact', label: 'CONTACT', href: 'contact.html' }
];

var githubUrl = 'https://github.com/yexjinxk/portfolio-2027';

// 모바일 메뉴의 WORK 하위 카테고리 — key 는 work.html 카테고리 버튼의 data-category 와 같아야 함
var workCategories = [
    { key: 'detail',    label: 'Detail Page' },
    { key: 'website',   label: 'Website' },
    { key: 'promotion', label: 'Promotion' },
    { key: 'visual',    label: 'Visual' }
];
var mobileMenuQuery = '(max-width:767px)'; // styles/header.css 의 모바일 브레이크포인트와 동일

$(document).ready(function() {
    var currentPage = $('body').data('page') || 'about';

    var menuHtml = '';
    $.each(headerMenu, function(i, item) {
        var isActive = item.page === currentPage;
        menuHtml += '<li><a href="' + item.href + '"' +
            (isActive ? ' class="active" aria-current="page"' : '') + '>' + item.label + '</a></li>';
    });

    // 경로가 없으면 href 를 생략해 클릭해도 이동하지 않게
    var pdfUrl = $.trim(resumePdfUrl);
    var resumeAttr = pdfUrl ? ' href="' + pdfUrl + '" target="_blank" rel="noopener noreferrer"' : '';

    var mobileHtml = '';
    $.each(headerMenu, function(i, item) {
        if (item.page === 'work') {
            var subHtml = '';
            $.each(workCategories, function(j, cat) {
                subHtml += '<li><a href="' + item.href + '#' + cat.key + '" data-category="' + cat.key + '">' + cat.label + '</a></li>';
            });
            mobileHtml += '<li class="m_work">' +
                '<button type="button" class="m_link m_work_btn" aria-expanded="false" aria-controls="m_work_sub">' +
                    item.label + '<span class="m_icon" aria-hidden="true"></span>' +
                '</button>' +
                '<ul class="m_sub" id="m_work_sub">' + subHtml + '</ul>' +
            '</li>';
        } else {
            mobileHtml += '<li><a class="m_link" href="' + item.href + '" data-page="' + item.page + '"' +
                (item.page === currentPage ? ' aria-current="page"' : '') + '>' + item.label + '</a></li>';
        }
    });

    $('#header').html(
        '<div class="header_inner">' +
            '<h1 class="logo"><a href="index.html"><img src="imgs/about/logo.svg" alt="Y2JIN"></a></h1>' +
            '<nav class="header_nav" aria-label="주요 메뉴"><ul>' + menuHtml + '</ul></nav>' +
            '<div class="header_util">' +
                '<a class="resume"' + resumeAttr + '>RESUME ↗</a>' +
                '<a class="github" href="' + githubUrl + '" target="_blank" rel="noopener noreferrer" aria-label="GitHub 저장소 (새 창)">' +
                    '<img src="imgs/about/GitHub_Invertocat_Black.svg" alt="">' +
                '</a>' +
            '</div>' +
            '<button type="button" class="menu_btn" aria-expanded="false" aria-controls="m_menu" aria-label="메뉴 열기"></button>' +
        '</div>' +
        '<nav class="m_menu" id="m_menu" aria-label="모바일 메뉴"><ul>' + mobileHtml + '</ul></nav>'
    );

    /* 모바일 메뉴 */
    var $html = $('html');
    var $menuBtn = $('#header .menu_btn');
    var $workBtn = $('#header .m_work_btn');
    var $workSub = $('#header .m_sub');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var subDuration = reduceMotion ? 0 : 280;

    // jQuery slide 는 높이와 위아래 여백을 함께 바꿔 CONTACT 가 자연스럽게 밀리고, 접히면 여백까지 사라짐
    function setWorkOpen(open, animate) {
        $workBtn.attr('aria-expanded', open ? 'true' : 'false').closest('.m_work').toggleClass('is_open', open);
        $workSub.stop(true, true);
        if (!animate) $workSub.toggle(open);
        else if (open) $workSub.slideDown(subDuration);
        else $workSub.slideUp(subDuration);
    }
    function openMenu() {
        setWorkOpen(false, false);
        $html.addClass('menu_open'); // 배경 스크롤 잠금 (styles/header.css)
        $menuBtn.attr({ 'aria-expanded': 'true', 'aria-label': '메뉴 닫기' });
    }
    function closeMenu() {
        $html.removeClass('menu_open');
        $menuBtn.attr({ 'aria-expanded': 'false', 'aria-label': '메뉴 열기' });
    }

    $menuBtn.on('click', function() {
        if ($html.hasClass('menu_open')) closeMenu();
        else openMenu();
    });
    $workBtn.on('click', function() {
        setWorkOpen($(this).attr('aria-expanded') !== 'true', true);
    });

    // 지금 보고 있는 페이지면 이동 대신 맨 위로
    $('#header .m_menu a[data-page]').on('click', function(e) {
        closeMenu();
        if ($(this).data('page') === currentPage) {
            e.preventDefault();
            window.scrollTo(0, 0);
        }
    });
    // Work 화면이면 본문 카테고리 버튼을 대신 누르고, 다른 페이지면 work.html#카테고리 로 이동
    $('#header .m_sub a').on('click', function(e) {
        var $target = $('#work .work_category button[data-category="' + $(this).data('category') + '"]');
        closeMenu();
        if ($target.length) {
            e.preventDefault();
            $target.trigger('click');
            window.scrollTo(0, 0);
        }
    });

    if (window.matchMedia) {
        var mobileMq = window.matchMedia(mobileMenuQuery);
        var onMqChange = function() { if (!mobileMq.matches) closeMenu(); };
        if (mobileMq.addEventListener) mobileMq.addEventListener('change', onMqChange);
        else if (mobileMq.addListener) mobileMq.addListener(onMqChange);
    }
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape' && $html.hasClass('menu_open')) {
            closeMenu();
            $menuBtn[0].focus();
        }
    });
});
