$(document).ready(function() {
    // 헤더 RESUME 과 같은 resumePdfUrl 사용 — 비어 있으면 href 를 붙이지 않아 클릭해도 이동하지 않음
    var pdfUrl = $.trim(resumePdfUrl);
    if (pdfUrl) {
        $('#contact_page .btn_resume').attr({
            href: pdfUrl,
            target: '_blank',
            rel: 'noopener noreferrer'
        });
    }
});
