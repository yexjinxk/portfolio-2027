$(function(){
    // CSS 미디어쿼리(min-width:1401px)와 같은 기준 — $(window).width() 는 스크롤바를 빼서 1401~1415px 구간이 어긋남
    const desktopQuery = window.matchMedia('(min-width:1401px)');
    const isDesktop = () => desktopQuery.matches;

    const $sitemap = $('#sitemap');
    const $menuBtn = $('.gnb_all_menu');

    let isGnbAreaVisible = false;
    let isLogoTwo = false;
    let currentMode = null;

    // PC/모바일 구간이 바뀔 때만 다시 설정 (모바일 주소창 표시·숨김 같은 리사이즈에서 열린 메뉴가 닫히지 않게)
    function handleResize() {
        const mode = isDesktop() ? 'desktop' : 'mobile';
        if (mode === currentMode) return;
        currentMode = mode;

        const gnbArea = $('.gnb-area');
        if (mode === 'desktop') {
            gnbArea.show();
            $('.gnb-nav').addClass('pc');
            gnbArea.css('padding-top', '');
        } else {
            gnbArea.hide();
            $('.gnb-nav').removeClass('pc');
        }
        isGnbAreaVisible = false;
        isLogoTwo = false;
        $('#header').removeClass('is-gnb-open');
        $('html').removeClass('gnb-open');
        closeSitemap(false);
    }

    handleResize();
    $(window).on('resize', handleResize);

    // PC sec2~sec5 공통 높이: 가장 긴 콘텐츠 높이를 --sec-h 로 전달
    function syncSectionHeight() {
        if (!isDesktop()) return;
        let max = 0;
        $('#sec2 .conwrap, #sec3 .conwrap, #sec4 .conwrap, #sec5 .titlearea').each(function(){
            max = Math.max(max, this.offsetHeight);
        });
        document.documentElement.style.setProperty('--sec-h', max + 'px');
    }
    syncSectionHeight();
    $(window).on('resize load', syncSectionHeight);
    document.fonts.ready.then(syncSectionHeight);

    // PC 드롭다운(흰 배경 + 하위 메뉴): 대분류(.depth1)에 마우스를 올렸을 때만 표시
    // 로고·카테고리 사이 빈 공간 등 헤더의 다른 영역에서는 열리지 않음
    // 대분류 사이를 옮겨 갈 때 닫혔다 열리며 깜빡이지 않도록 닫기를 잠깐 늦춤
    let dropdownTimer = null;
    function openDropdown() {
        clearTimeout(dropdownTimer);
        if ($('#header').hasClass('is-dropdown')) return;
        $('#header').addClass('is-dropdown');
        $('.headbg').stop(0).slideDown(200);
        $('.logo-change').attr('src', 'imgs/logo2.png');
        $('.right-box .gnb_all_menu img').attr('src', './imgs/menu2.png');
        $('.language ul > li:first-child > a').css('color', '#000');
        $('.language ul > li:nth-child(2) > a').css('color', '#7d7d7d');
        $('.gnb-nav.pc>.depth1 a').css('color', '#000');
        $('.right-box .cbtn').css('border', '1px solid #000');
        $('.right-box .cbtn > p').css('color', '#000');
    }
    function closeDropdown() {
        $('#header').removeClass('is-dropdown');
        $('.headbg').stop(0).slideUp(200);
        $('.right-box .gnb_all_menu img').attr('src', './imgs/menu2.png');
        $('.gnb-nav.pc>.depth1 a').css('color', '#111');

        if ($(window).scrollTop() === 0) {
            $('.logo-change').attr('src', 'imgs/logo1.png');
            $('.gnb-nav.pc > .depth1 > a').css('color', '#fff');
            $('.right-box .gnb_all_menu img').attr('src', './imgs/menu.png');
            $('.language ul > li:first-child > a').css('color', '#fff');
            $('.language ul > li:nth-child(2) > a').css('color', 'rgba(255,255,255,0.55)');
            $('.right-box .cbtn').css('border', '1px solid #fff');
            $('.right-box .cbtn > p').css('color', '#fff');
        }
    }
    $('.gnb-nav > .depth1').on('mouseenter', function(){
        if (isDesktop()) openDropdown();
    }).on('mouseleave', function(){
        if (!isDesktop()) return;
        clearTimeout(dropdownTimer);
        dropdownTimer = setTimeout(closeDropdown, 150);
    });

    // 스크롤 시 헤더 변경
    $(window).scroll(function() {
        if(isGnbAreaVisible){
            return;
        }

        if ($(this).scrollTop() > 0) {
            $('#header').css('background-color', 'white');
            $('#header .logo-change').attr('src', './imgs/logo2.png');
            $('.right-box .gnb_all_menu img').attr('src', './imgs/menu2.png');
            $('.right-box .cbtn .contact').css('color', 'black');
            $('.right-box .cbtn').css('border', '1px solid #000');
            $('.gnb-nav.pc > .depth1 >a').css('color', '#000');
            $('#header .right-box > .language ul > li:first-child > a').css('color', '#000');
            $('#header .right-box > .language ul > li:nth-child(2) > a').css('color', '#0000008c');
        } else {
            $('#header').css('background-color', 'transparent');
            $('#header .logo-change').attr('src', './imgs/logo1.png');
            $('.right-box .gnb_all_menu img').attr('src', './imgs/menu.png');
            $('.right-box .cbtn .contact').css('color', '#fff');
            $('.right-box .cbtn').css('border', '1px solid #fff');
            $('.gnb-nav.pc > .depth1 >a').css('color', '#fff');
            $('#header .right-box > .language ul > li:first-child > a').css('color', '#fff');
            $('#header .right-box > .language ul > li:nth-child(2) > a').css('color', '#ffffff8c');
        }
    });

    // 메인 배너 스크롤 버튼 → #sec2 로 부드럽게 이동 (PC 고정 헤더 높이는 CSS scroll-margin-top 으로 보정)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('#sec1 .btn-scroll').closest('a').on('click', function(e){
        e.preventDefault();
        document.getElementById('sec2').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    // PC 섹션 단위 슬라이드 전환 (휠·트랙패드) — 모바일·태블릿은 기본 터치 스크롤 그대로
    // - 아래로: 다음 섹션 / 위로: 이전 섹션, 0.6초 감속(easeOutCubic) 이동
    // - 섹션 시작 위치 = 섹션 위치 - 고정 헤더 높이 (sec1 은 맨 위), 마지막 단계는 푸터가 보이는 페이지 끝
    // - 화면보다 긴 섹션은 일반 스크롤로 끝까지 읽고, 끝에 닿은 뒤 새로 스크롤하면 다음 섹션으로
    // - 트랙패드 관성처럼 이어지는 입력은 200ms 멈출 때까지 한 동작으로 보고 한 번만 전환
    (function sectionSlide() {
        const sections = ['#sec1', '#sec2', '#sec3', '#sec4', '#sec5', '#sec6']
            .map(function (s) { return document.querySelector(s); })
            .filter(Boolean);
        if (!sections.length) return;

        const DURATION = 600;   // 전환 시간(ms)
        const QUIET = 200;      // 이 시간 동안 휠 입력이 없으면 한 동작이 끝난 것으로 판단
        const THRESHOLD = 20;   // 살짝 닿은 정도의 작은 입력으로는 전환하지 않음(px)
        const TOL = 2;          // 소수점 스크롤 위치 오차 허용(px)

        let animating = false;  // 전환 애니메이션 중
        let consumed = false;   // 현재 스크롤 동작이 이미 전환·멈춤에 쓰였음
        let quietTimer = null;
        let lastWheel = 0;      // 마지막 휠 입력 시각
        let sum = 0;

        function headerOffset() {
            const h = document.getElementById('header');
            return h && getComputedStyle(h).position === 'fixed' ? h.offsetHeight : 0;
        }
        function maxScroll() {
            return document.documentElement.scrollHeight - window.innerHeight;
        }
        // 멈출 위치 목록: 각 섹션 시작 + (푸터가 남아 있으면) 페이지 끝
        function getStops() {
            const off = headerOffset();
            const y = window.scrollY;
            const max = maxScroll();
            const stops = sections.map(function (el, i) {
                return i === 0 ? 0 : Math.min(max, Math.round(el.getBoundingClientRect().top + y - off));
            });
            if (max > stops[stops.length - 1] + TOL) stops.push(max);
            return stops;
        }

        // 마지막 휠 입력 뒤 QUIET 동안 입력이 없으면 한 동작이 끝난 것으로 보고 다음 전환을 허용
        function release() {
            consumed = false;
            sum = 0;
        }
        function armQuiet() {
            lastWheel = performance.now();
            clearTimeout(quietTimer);
            quietTimer = setTimeout(function () {
                if (!animating) release(); // 애니메이션 중이면 끝날 때 판단
            }, QUIET);
        }

        function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

        function animateTo(target) {
            consumed = true;
            const start = window.scrollY;
            const dist = target - start;
            if (Math.abs(dist) < 1) return;
            if (reduceMotion) { window.scrollTo(0, target); return; }
            animating = true;
            let t0 = null;
            function step(now) {
                if (t0 === null) t0 = now;
                const p = Math.min(1, (now - t0) / DURATION);
                window.scrollTo(0, start + dist * easeOutCubic(p));
                if (p < 1) {
                    requestAnimationFrame(step);
                } else {
                    animating = false;
                    // 이동 중에도 입력이 이어졌다면(트랙패드 관성) 멈출 때까지 기다리고, 아니면 바로 다음 입력 허용
                    const idle = performance.now() - lastWheel;
                    clearTimeout(quietTimer);
                    if (idle >= QUIET) release();
                    else quietTimer = setTimeout(release, QUIET - idle);
                }
            }
            requestAnimationFrame(step);
        }

        // 작은 입력은 모아서 일정 크기 이상일 때만 전환
        function enough(dy) {
            if (Math.sign(sum) !== Math.sign(dy)) sum = 0;
            sum += dy;
            return Math.abs(sum) >= THRESHOLD;
        }

        window.addEventListener('wheel', function (e) {
            if (!isDesktop() || e.ctrlKey || $sitemap.hasClass('is-open')) return;

            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
            const dy = e.deltaY * unit;
            if (Math.abs(e.deltaX * unit) > Math.abs(dy) || dy === 0) return; // 가로 스크롤은 그대로

            armQuiet();
            if (animating) { e.preventDefault(); return; }
            if (consumed) { e.preventDefault(); return; }

            const stops = getStops();
            const n = stops.length;
            const y = window.scrollY;
            const vh = window.innerHeight;

            let i = 0; // 현재 구간: 시작 위치가 현재 스크롤 위치 이하인 마지막 단계
            for (let k = 0; k < n; k++) {
                if (stops[k] <= y + TOL) i = k;
            }
            // 현재 구간의 끝이 화면 하단에 닿는 위치 — 시작보다 크면 화면보다 긴 섹션
            const readEnd = i < n - 1 ? stops[i + 1] - vh : stops[i];
            const isLong = readEnd > stops[i] + TOL;

            if (dy > 0) {
                if (i >= n - 1) return; // 페이지 끝
                if (isLong && y < readEnd - TOL) {
                    // 긴 섹션: 일반 스크롤, 섹션 끝을 넘지 않게 멈춤
                    if (y + dy > readEnd) {
                        e.preventDefault();
                        window.scrollTo(0, readEnd);
                        consumed = true;
                    }
                    return;
                }
                e.preventDefault();
                if (enough(dy)) animateTo(stops[i + 1]);
            } else {
                if (y > stops[i] + TOL) {
                    if (isLong) {
                        // 긴 섹션: 일반 스크롤, 섹션 시작을 넘지 않게 멈춤
                        if (y + dy < stops[i]) {
                            e.preventDefault();
                            window.scrollTo(0, stops[i]);
                            consumed = true;
                        }
                        return;
                    }
                    // 짧은 섹션 중간(스크롤바 등으로 어긋난 위치)이면 그 섹션 시작으로
                    e.preventDefault();
                    if (enough(dy)) animateTo(stops[i]);
                    return;
                }
                if (i === 0) return; // 맨 위
                // 이전 섹션으로: 긴 섹션이면 끝부분(이어서 위로 읽도록), 아니면 시작 위치
                e.preventDefault();
                if (enough(dy)) animateTo(Math.max(stops[i - 1], stops[i] - vh));
            }
        }, { passive: false });
    })();

    // PC 전체 메뉴(사이트맵): 헤더 GNB 의 대분류·중분류를 그대로 옮겨 생성 (메뉴는 GNB 한 곳에서만 관리)
    const $sitemapInner = $sitemap.find('.sitemap-inner');
    $('.gnb-nav > .depth1').each(function(i){
        const $cell = $('<div class="sm-cell"></div>');
        $cell.append($('<span class="sm-num" aria-hidden="true"></span>').text(String(i + 1).padStart(2, '0')));
        $cell.append($('<h2 class="sm-tit"></h2>').text($(this).children('a').text()));
        const $list = $('<ul class="sm-list"></ul>');
        $(this).find('.gnb-depth2 > li').each(function(){
            // 글자를 span 으로 감싸 호버 밑줄이 메인 GNB 처럼 글자 폭·글자 바로 아래에 생기게
            $list.append($('<li></li>').append($('<span></span>').text($(this).text())));
        });
        $sitemapInner.append($cell.append($list));
    });

    // 닫기 버튼을 햄버거 아이콘과 같은 위치·크기로 (열고 닫을 때 버튼이 움직이지 않게)
    function placeSitemapClose() {
        const r = $menuBtn.find('img')[0].getBoundingClientRect();
        $sitemap.find('.sitemap-close').css({ top: r.top, left: r.left, width: r.width, height: r.height });
    }
    $(window).on('resize', function(){
        if ($sitemap.hasClass('is-open')) placeSitemapClose();
    });

    function openSitemap() {
        placeSitemapClose();
        $sitemap.addClass('is-open').attr('aria-hidden', 'false').scrollTop(0);
        $('html').addClass('sitemap-open');
        $menuBtn.attr('aria-expanded', 'true');
        $sitemap.find('.sitemap-close')[0].focus({ preventScroll: true });
    }
    function closeSitemap(returnFocus) {
        if (!$sitemap.hasClass('is-open')) return;
        $sitemap.removeClass('is-open').attr('aria-hidden', 'true');
        $('html').removeClass('sitemap-open');
        $menuBtn.attr('aria-expanded', 'false');
        if (returnFocus) $menuBtn[0].focus({ preventScroll: true });
    }
    $sitemap.find('.sitemap-close').on('click', function(){ closeSitemap(true); });
    $(document).on('keydown', function(e){
        if (e.key === 'Escape') closeSitemap(true);
    });

    // 햄버거 버튼: PC 는 사이트맵, 모바일·태블릿은 기존 전체 메뉴
    // href="#" 기본 동작(맨 위로 이동)을 막아 현재 스크롤 위치에서 메뉴가 열리고 닫힘
    $menuBtn.click(function(e){
        e.preventDefault();
        if(isDesktop()){
            openSitemap();
            return;
        }
        $('.gnb-area').toggleClass('show');
        $('.gnb-area').toggle();
        isGnbAreaVisible = !isGnbAreaVisible;
        $('#header').toggleClass('is-gnb-open', isGnbAreaVisible);
        $('html').toggleClass('gnb-open', isGnbAreaVisible);
        $menuBtn.attr('aria-expanded', isGnbAreaVisible ? 'true' : 'false');

        if (isLogoTwo) {
            $('.logo-change').attr('src', 'imgs/logo1.png');
            $('.gnb_all_menu img').attr('src', 'imgs/menu.png');
            $('.cbtn p').css('color','#ffffff');
            $('.right-box .cbtn').css('border', '');
            $('#header').css('background-color','');
        } else {
            $('.logo-change').attr('src', 'imgs/logo2.png');
            $('.gnb_all_menu img').attr('src', 'imgs/menu2.png');
            $('.cbtn p').css('color','#000000');
            $('.right-box .cbtn').css('border', '1px solid #000');
            $('#header').css('background-color','#f4f4f4');
        }
        isLogoTwo = !isLogoTwo;
    });

    // 하위 메뉴 펼침은 모바일 전체 메뉴에서만 — PC 는 CSS 호버로 표시되므로 클릭 시 이동만 막음
    // (PC 에서 slideToggle 이 남긴 inline display:none 때문에 클릭한 메뉴의 호버 드롭다운이 열리지 않던 문제)
    $('.gnb-wrap .depth1>a').on('click', function(e) {
        e.preventDefault();
        if (isDesktop()) return;
        const $depth1 = $(this).parent();
        $depth1.toggleClass('on');
        $depth1.find('.dept2-wrap').stop().slideToggle();
    });

    // 카드 슬라이더 (sec2·sec3·sec4): 카드 한 장(너비 + 오른쪽 여백)씩 순환 이동
    // 이동 폭을 실제 카드 크기로 계산 — 고정값(415px)이라 PC sec3·태블릿 sec4 에서 카드가 반쯤 걸쳐 멈추던 문제
    function slideCards(section, dir) {
        const $wrap = $(section + ' .cardnews-wrap');
        if ($wrap.is(':animated')) return;
        const step = $wrap.children().first().outerWidth(true);
        if (dir > 0) {
            $wrap.animate({ marginLeft: -step }, 300, function () {
                $wrap.append($wrap.children().first()).css('margin-left', 0);
            });
        } else {
            $wrap.prepend($wrap.children().last()).css('margin-left', -step)
                .animate({ marginLeft: 0 }, 300);
        }
    }

    $.each(['#sec2', '#sec3', '#sec4'], function (i, section) {
        $(section + ' .btn-prev').click(function (e) {
            e.preventDefault();
            slideCards(section, -1);
        });
        $(section + ' .btn-next').click(function (e) {
            e.preventDefault();
            slideCards(section, 1);
        });
    });
});
