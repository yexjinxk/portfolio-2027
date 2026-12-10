// 이전 디자인 포트폴리오 PDF 경로 (예: 'files/portfolio.pdf')
// 비워두면 모달에 imgs/pf04/web design.png 를 표시
var portfolioPdfUrl = '';

var pdfjsSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
var pdfjsWorkerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// 상세 모달: 썸네일(1.png) 폴더의 2번 ~ detailLast 번 이미지를 이어 붙임
// .png 가 없으면 .gif, 둘 다 없으면 그 번호는 건너뜀 — 40번보다 큰 번호가 생기면 detailLast 를 늘릴 것
var detailFirst = 2;
var detailLast = 40;
var detailExts = ['png', 'gif'];

// 미리보기 속도: 1초에 썸네일 너비의 몇 배만큼 흐를지
var previewSpeed = 0.5;

$(document).ready(function() {
    var $category = $('#work .work_category button');
    var $thumbGrid = $('#work .work_thumb, #work .work_web');

    $category.on('click', function() {
        var category = $(this).data('category');
        $category.removeClass('active').attr('aria-pressed', 'false');
        $(this).addClass('active').attr('aria-pressed', 'true');
        stopPreview();
        $thumbGrid.each(function() {
            $(this).prop('hidden', $(this).data('category') !== category);
        });
    });

    /* 이전 디자인 포트폴리오 PDF 모달 */
    var $openBtn = $('#work .btn_pdf');
    var $modal = $('#portfolio_pdf_modal .modal-backdrop.components');
    var $viewer = $modal.find('.pdf_viewer');
    var $closeBtn = $modal.find('.btn-close');
    var pdfState = '';
    var scrollY = 0;

    function showMessage(text, linkUrl) {
        var $msg = $('<p class="pdf_message"></p>').text(text);
        if (linkUrl) {
            $msg.append($('<a target="_blank" rel="noopener noreferrer">PDF 새 탭에서 열기 ↗</a>').attr('href', linkUrl));
        }
        $viewer.empty().append($msg);
    }

    function renderPage(pdf, num, width, ratio) {
        return pdf.getPage(num).then(function(page) {
            var scale = width / page.getViewport({ scale: 1 }).width;
            var viewport = page.getViewport({ scale: scale * ratio });
            var canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', '포트폴리오 ' + num + '페이지');
            $viewer.append(canvas);
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
        });
    }

    function loadPdf() {
        var url = $.trim(portfolioPdfUrl);
        if (!url) return; // PDF 가 없으면 마크업의 대체 이미지를 그대로 사용
        if (pdfState) return;

        pdfState = 'loading';
        showMessage('포트폴리오 PDF를 불러오는 중입니다.');

        $.ajax({ url: pdfjsSrc, dataType: 'script', cache: true })
            .then(function() {
                pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerSrc;
                return pdfjsLib.getDocument(url).promise;
            })
            .then(function(pdf) {
                var width = $viewer.width();
                var ratio = Math.min(window.devicePixelRatio || 1, 2);
                var chain = Promise.resolve();
                $viewer.empty();
                for (var i = 1; i <= pdf.numPages; i++) {
                    chain = chain.then(renderPage.bind(null, pdf, i, width, ratio));
                }
                return chain;
            })
            .then(function() {
                pdfState = 'done';
            })
            .catch(function() {
                pdfState = ''; // 다음에 열 때 다시 시도
                showMessage('포트폴리오 PDF를 불러오지 못했습니다.', url);
            });
    }

    var $pdfOpener = $openBtn.first();

    function openModal() {
        $pdfOpener = $(this).is('.btn_pdf') ? $(this) : $openBtn.first();
        scrollY = window.pageYOffset;
        $modal.show();
        loadPdf();
        $closeBtn[0].focus({ preventScroll: true });
    }

    function closeModal() {
        $modal.fadeOut(250);
        window.scrollTo(0, scrollY);
        $pdfOpener[0].focus({ preventScroll: true });
    }

    $openBtn.on('click', openModal);
    $closeBtn.on('click', closeModal);

    // 딤드 배경 클릭으로 닫기 — 누른 곳과 뗀 곳이 모두 딤드일 때만
    // (PDF 스크롤바를 끌다 바깥에서 놓았을 때 닫히지 않도록)
    var pdfDownOnDim = false;
    function isPdfDim(target) {
        return !$(target).closest('#portfolio_pdf_modal .contents, #portfolio_pdf_modal .btn-close').length;
    }
    $modal.on('pointerdown', function(e) {
        pdfDownOnDim = isPdfDim(e.target);
    });
    $modal.on('click', function(e) {
        if (pdfDownOnDim && isPdfDim(e.target)) closeModal();
        pdfDownOnDim = false;
    });

    $(document).on('keydown', function(e) {
        if (e.key === 'Escape' && $modal.is(':visible')) closeModal();
    });

    // 모달이 열린 동안 PDF 영역 밖의 휠·터치 스크롤이 뒤 페이지로 전달되지 않도록
    $modal.on('wheel touchmove', function(e) {
        if (!$(e.target).closest('.pdf_viewer').length) e.preventDefault();
    });
    /* 상세 모달 — Esc 로는 닫히지 않음 */
    var $thumbBtn = $('#work .thumb_btn');
    var $detail = $('#product_detail_modal .modal-backdrop.components');
    var $detailScroll = $detail.find('.detail_scroll');
    var $detailClose = $detail.find('.btn-close');
    var detailFolder = '';
    var $detailOpener = $();
    var detailScrollY = 0;

    function detailImage(folder, num, extIndex, done) {
        var $img = $('<img alt="">');
        $img.on('load', done);
        $img.on('error', function() {
            if (extIndex + 1 < detailExts.length) {
                $img.replaceWith(detailImage(folder, num, extIndex + 1, done));
            } else {
                $img.remove();
                done();
            }
        });
        $img.attr('src', encodeURI(folder + '/' + num + '.' + detailExts[extIndex]));
        return $img;
    }

    // 모달과 썸네일 미리보기가 함께 사용. 모든 번호의 확인이 끝나면 resolve
    function fillDetailList($box, folder) {
        var total = detailLast - detailFirst + 1;
        var settled = 0;
        $box.empty();
        return new Promise(function(resolve) {
            function done() {
                settled++;
                if (settled !== total) return;
                // 2번 이후 이미지가 없는 폴더는 빈 모달 대신 1.png 를 표시
                if (!$box.children('img').length) {
                    $box.append($('<img alt="">').attr('src', encodeURI(folder + '/1.png')));
                }
                resolve();
            }
            for (var i = detailFirst; i <= detailLast; i++) {
                $box.append(detailImage(folder, i, 0, done));
            }
        });
    }

    // Website 카드용: '#' 으로 시작하는 항목은 섹션 제목, 없는 파일은 건너뜀
    function fillImageList($box, items) {
        $box.empty();
        $.each(items, function(i, item) {
            if (item.charAt(0) === '#') {
                $box.append($('<p class="detail_heading"></p>').text($.trim(item.slice(1)).toUpperCase()));
                return;
            }
            var $img = $('<img alt="">').on('error', function() { $(this).remove(); });
            if (/_mo\.[a-z]+$/i.test(item)) $img.addClass('is_mobile'); // Main_page_mo 는 폰 너비로 표시
            $box.append($img.attr('src', encodeURI(item)));
        });
    }

    function openDetail() {
        var images = $.trim($(this).attr('data-images') || '');
        var folder = images || $(this).data('folder');
        $detailOpener = $(this);
        detailScrollY = window.pageYOffset;
        if (folder !== detailFolder) {
            detailFolder = folder;
            if (images) fillImageList($detailScroll, images.split(/\s*,\s*/));
            else fillDetailList($detailScroll, folder);
        }
        $detail.toggleClass('is_web', !!images);
        stopPreview();
        $detail.attr('aria-label', $(this).children('img').attr('alt') + ' 상세페이지');
        $detail.show();
        $detailScroll.scrollTop(0);
        $detailClose[0].focus({ preventScroll: true });
    }

    function closeDetail() {
        $detail.fadeOut(250);
        window.scrollTo(0, detailScrollY);
        if ($detailOpener.length) $detailOpener[0].focus({ preventScroll: true });
    }

    $thumbBtn.on('click', openDetail);
    $('#work button.web_btn').on('click', openDetail); // a.web_btn 은 프로젝트 페이지를 새 탭으로 여는 링크
    $detailClose.on('click', closeDetail);

    // 딤드 배경 클릭으로 닫기
    $detail.on('click', function(e) {
        if (!$(e.target).closest('#product_detail_modal .contents, #product_detail_modal .btn-close').length) closeDetail();
    });

    // 상세 이미지 영역 밖의 휠·터치 스크롤이 뒤 페이지로 전달되지 않도록
    $detail.on('wheel touchmove', function(e) {
        if (!$(e.target).closest('.detail_scroll').length) e.preventDefault();
    });

    /* Visual 확대 모달 */
    var $visualBtn = $('#work .visual_btn');
    var $visual = $('#visual_modal .modal-backdrop.components');
    var $visualView = $visual.find('.visual_view');
    var $visualClose = $visual.find('.btn-close');
    var $visualOpener = $();
    var visualScrollY = 0;
    var visualMargin = 16; // 화면 가장자리 여백 (CSS 의 calc(100vw - 32px) 과 같은 기준)
    var visualGap = 8; // CSS .visual_view gap 과 동일
    var scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

    // 여러 장(data-full)을 원본 비율로, 전체가 화면 안에 들어오도록 크기 계산
    function fitVisual() {
        var $imgs = $visualView.children('img');
        if ($imgs.length < 2) return;
        var ratios = [];
        for (var i = 0; i < $imgs.length; i++) {
            if (!$imgs[i].naturalWidth) return; // 불러오는 중이면 load 이벤트에서 다시 호출
            ratios.push($imgs[i].naturalWidth / $imgs[i].naturalHeight);
        }
        var availW = document.documentElement.clientWidth - visualMargin * 2; // 스크롤바 제외
        var availH = document.documentElement.clientHeight - visualMargin * 2;
        var gaps = visualGap * (ratios.length - 1);
        var sumR = 0, sumInvR = 0;
        $.each(ratios, function(i, r) { sumR += r; sumInvR += 1 / r; });
        var rowH = Math.min(availH, (availW - gaps) / sumR);
        var colW = Math.min(availW, (availH - gaps) / sumInvR);
        // 데스크톱은 항상 가로 배치, 그보다 좁으면 이미지가 더 크게 보이는 배치
        var column = !window.matchMedia("(min-width:1024px)").matches && colW * colW * sumInvR > rowH * rowH * sumR;
        $visualView.toggleClass('is_column', column);
        $imgs.each(function(i) {
            var w = column ? colW : rowH * ratios[i];
            $(this).css({ width: Math.floor(w) + 'px', height: Math.floor(w / ratios[i]) + 'px' });
        });
        $visualView.addClass('is_fit');
    }

    function openVisual() {
        var $thumb = $(this).children('img');
        var full = $.trim($(this).attr('data-full') || '');
        var srcs = full ? full.split(/\s*,\s*/) : [$thumb.attr('src')];
        var multi = srcs.length > 1;
        $visualOpener = $(this);
        visualScrollY = window.pageYOffset;
        $visualView.empty().removeClass('is_fit is_column').toggleClass('is_multi', multi);
        $.each(srcs, function(i, src) {
            var $img = $('<img class="visual_full">').attr('alt', $thumb.attr('alt') + (multi ? ' (' + (i + 1) + '/' + srcs.length + ')' : ''));
            if (multi) $img.on('load', fitVisual);
            $visualView.append($img.attr('src', src));
        });
        $visual.show();
        fitVisual(); // 캐시된 이미지는 load 가 오지 않을 수 있어 바로 맞춤
        $visualClose[0].focus({ preventScroll: true });
    }

    $(window).on('resize', function() {
        if ($visual.is(':visible')) fitVisual();
    });

    function closeVisual() {
        $visual.fadeOut(250);
        window.scrollTo(0, visualScrollY);
        if ($visualOpener.length) $visualOpener[0].focus({ preventScroll: true });
    }

    $visualBtn.on('click', openVisual);
    $visualClose.on('click', closeVisual);

    $visual.on('click', function(e) {
        if (!$(e.target).closest('.visual_full, .btn-close').length) closeVisual();
    });

    // 모달이 열린 동안 모달 안·뒤 페이지 모두 스크롤 막음 (휠·터치·키보드)
    $visual.on('wheel touchmove', function(e) {
        e.preventDefault();
    });
    $(document).on('keydown', function(e) {
        if ($visual.is(':visible') && scrollKeys.indexOf(e.key) !== -1 && !(e.key === ' ' && $(e.target).is('button'))) e.preventDefault(); // X 버튼의 스페이스 입력은 허용
    });

    /* 썸네일 미리보기 — 상세 이미지 목록이 썸네일 안에서 위로 흐름. 이미지는 처음 호버한 카드만 불러옴 */
    var previewReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 호버 스크롤은 데스크톱 + 마우스에서만 — 터치에서는 정지 상태로 두고 탭 한 번에 모달을 연다
    var hoverQuery = window.matchMedia ? window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)') : null;
    function canHoverScroll(e) {
        return !!hoverQuery && hoverQuery.matches && e.originalEvent.pointerType === 'mouse';
    }
    var $previewBtn = $();
    var previewFrame = 0;

    function previewTrack($btn) {
        var $track = $btn.data('previewTrack');
        if (!$track) {
            $track = $('<span class="thumb_preview_track"></span>');
            $btn.append($('<span class="thumb_preview" aria-hidden="true"></span>').append($track));
            $btn.data('previewTrack', $track);
            $btn.data('previewReady', fillDetailList($track, $btn.data('folder')));
        }
        return $track;
    }

    // 앞에서부터 연속으로 불러온 이미지까지만 스크롤 (늦게 불러온 중간 이미지 때문에 화면이 튀지 않게)
    function previewLimit(track) {
        var imgs = track.children;
        for (var i = 0; i < imgs.length; i++) {
            if (!(imgs[i].complete && imgs[i].naturalWidth)) return imgs[i].offsetTop;
        }
        return track.offsetHeight;
    }

    function startPreview($btn) {
        if ($detail.is(':visible')) return;
        stopPreview();
        $previewBtn = $btn;
        var $track = previewTrack($btn);
        var track = $track[0];
        var box = $btn[0];
        var allSettled = false;
        var offset = 0;
        var last = 0;

        $btn.data('previewReady').then(function() { allSettled = true; });
        $track.css('transform', 'translate3d(0, 0, 0)');

        function step(now) {
            if (!$previewBtn.is($btn)) return;
            var first = track.children[0];
            if (first && first.complete && first.naturalWidth) {
                $btn.addClass('is_preview');
                var dt = last ? Math.min(now - last, 100) / 1000 : 0;
                var max = Math.max(0, previewLimit(track) - box.clientHeight);
                offset = Math.min(offset + box.clientWidth * previewSpeed * dt, max);
                track.style.transform = 'translate3d(0, ' + (-offset) + 'px, 0)';
                if (allSettled && offset >= Math.max(0, track.offsetHeight - box.clientHeight)) return;
            }
            last = now;
            previewFrame = requestAnimationFrame(step);
        }
        previewFrame = requestAnimationFrame(step);
    }

    function stopPreview() {
        cancelAnimationFrame(previewFrame);
        if ($previewBtn.length) $previewBtn.removeClass('is_preview');
        $previewBtn = $();
    }

    /* Website 썸네일 호버 스크롤 — 프레임은 고정, 이미지만 이동 */
    var webReturnTime = 0.6; // 맨 위로 돌아오는 시간(초)
    var webScrollSlow = 1.3; // Detail Page 미리보기보다 30% 느리게

    function webScroll($btn, toBottom) {
        var img = $btn.children('img')[0];
        if (!img || $btn.hasClass('is_contain')) return;
        var distance = Math.max(0, img.offsetHeight - $btn[0].clientHeight);
        if (toBottom && distance < 1) return;
        var duration = toBottom ? distance / ($btn[0].clientWidth * previewSpeed) * webScrollSlow : webReturnTime;
        img.style.transition = 'transform ' + duration + 's ' + (toBottom ? 'linear' : 'ease');
        img.style.transform = 'translate3d(0, ' + (toBottom ? -distance : 0) + 'px, 0)';
    }

    if (!previewReduce) {
        $('#work .web_btn').on('pointerenter', function(e) {
            if (canHoverScroll(e)) webScroll($(this), true);
        });
        $('#work .web_btn').on('pointerleave', function() {
            webScroll($(this), false);
        });
    }

    if (!previewReduce) {
        $thumbBtn.on('pointerenter', function(e) {
            if (canHoverScroll(e)) startPreview($(this));
        });
        $thumbBtn.on('pointerleave', function() {
            if ($previewBtn.is(this)) stopPreview();
        });
    }

    // 창을 줄여 조건에서 벗어나면 진행 중인 호버 스크롤을 멈추고 맨 위로
    if (hoverQuery) {
        var onHoverQueryChange = function() {
            if (hoverQuery.matches) return;
            stopPreview();
            $('#work .web_btn img').css({ transition: 'none', transform: '' });
        };
        if (hoverQuery.addEventListener) hoverQuery.addEventListener('change', onHoverQueryChange);
        else if (hoverQuery.addListener) hoverQuery.addListener(onHoverQueryChange);
    }

    // work.html#website 처럼 주소에 카테고리가 있으면 해당 목록으로 시작 (모바일 메뉴 링크)
    var startCategory = window.location.hash.slice(1);
    if (startCategory) $category.filter('[data-category="' + startCategory + '"]').trigger('click');
});
