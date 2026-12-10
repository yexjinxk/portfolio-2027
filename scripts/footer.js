var footerContact = {
    email: 'yejin8820@naver.com',
    phone: '010-5153-8820'
};

// [분류명, 설명]
var footerWorkList = [
    ['상세페이지', '화장품 상세페이지 · 건기식 상세페이지 · 뷰티 디바이스 상세페이지 · 디자인'],
    ['웹사이트', '카페24 홈페이지 제작 · 아마존 브랜드 스토어 제작 · 쇼피파이 쇼핑몰 제작 · 퍼블리싱'],
    ['프로모션', '기획전 · 이벤트 페이지 · 배너 · SNS 콘텐츠'],
    ['비주얼', 'AI 이미지 제작 · 이미지 합성 및 보정 · 인쇄물 디자인']
];

$(document).ready(function() {
    var listHtml = '';
    $.each(footerWorkList, function(i, item) {
        listHtml += '<dt>' + item[0] + '</dt><dd>' + item[1] + '</dd>';
    });

    $('#footer').html(
        '<div class="footer_inner">' +
            '<div class="ft_left">' +
                '<p class="ft_intro">' +
                    '웹 퍼블리싱과 다양한 시각 콘텐츠를 제작하는 김예진입니다. <br>' +
                    '상품 상세페이지부터 웹사이트, 프로모션, 비주얼 작업까지 <br>' +
                    '콘텐츠의 목적과 브랜드의 특성을 고려해 디자인합니다.' +
                '</p>' +
                '<dl class="ft_work">' + listHtml + '</dl>' +
            '</div>' +
            '<div class="ft_right">' +
                '<address class="ft_contact" id="contact">' +
                    '<span>contact<span class="ft_bar" aria-hidden="true">|</span>' +
                        '<a href="mailto:' + footerContact.email + '">' + footerContact.email + '</a></span>' +
                    '<span class="ft_dot" aria-hidden="true">·</span>' + // 모바일에서만 표시
                    '<a href="tel:' + footerContact.phone.replace(/-/g, '') + '">' + footerContact.phone + '</a>' +
                '</address>' +
                '<div class="ft_copy">' +
                    '<p class="ft_notice">' +
                        '본 포트폴리오에 수록된 실무 프로젝트의 저작권은 각 회사 및 해당 브랜드에 있으며, <br>' +
                        '개인의 작업 이력과 참여 내용을 소개하기 위한 목적으로 게재하였습니다.' +
                    '</p>' +
                    '<p class="ft_copyright">© 2026 Kim Ye Jin. All rights reserved.</p>' +
                '</div>' +
            '</div>' +
        '</div>'
    );
});
