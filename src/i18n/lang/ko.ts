import type { UIStrings } from "../types";

export default {
  nav: {
    home: "홈",
    posts: "글",
    tags: "태그",
    about: "소개",
    archives: "아카이브",
    search: "검색",
  },
  post: {
    publishedAt: "작성일",
    updatedAt: "수정일",
    sharePostIntro: "이 글 공유하기",
    sharePostOn: "{{platform}}에 이 글 공유하기",
    sharePostViaEmail: "이메일로 이 글 공유하기",
    tagLabel: "태그",
    backToTop: "맨 위로",
    tableOfContents: "목차",
    goBack: "뒤로 가기",
    editPage: "페이지 수정",
    previousPost: "이전 글",
    nextPost: "다음 글",
  },
  pagination: {
    prev: "이전",
    next: "다음",
    page: "페이지",
  },
  home: {
    socialLinks: "소셜 링크",
    featured: "추천 글",
    recentPosts: "최근 글",
    allPosts: "모든 글 보기",
  },
  footer: {
    copyright: "Copyright",
    allRightsReserved: "All rights reserved.",
  },
  pages: {
    tagTitle: "태그",
    tagDesc: "다음 태그가 포함된 글:",

    tagsTitle: "태그",
    tagsDesc: "블로그 글에 사용된 모든 태그입니다.",

    postsTitle: "글",
    postsDesc: "작성한 모든 기술 기록과 노트입니다.",

    archivesTitle: "아카이브",
    archivesDesc: "연도·월별로 정리한 모든 글입니다.",

    searchTitle: "검색",
    searchDesc: "제목, 본문, 태그로 글을 검색할 수 있습니다.",
  },
  a11y: {
    skipToContent: "본문으로 건너뛰기",
    skipTableOfContents: "목차 건너뛰기",
    openMenu: "메뉴 열기",
    closeMenu: "메뉴 닫기",
    toggleTheme: "테마 전환",
    searchPlaceholder: "글 검색...",
    noResults: "검색 결과가 없습니다",
    goToPreviousPage: "이전 페이지로 이동",
    goToNextPage: "다음 페이지로 이동",
  },
  notFound: {
    title: "404 페이지를 찾을 수 없음",
    message: "요청하신 페이지를 찾을 수 없습니다.",
    goHome: "홈으로 돌아가기",
  },
} satisfies UIStrings;
