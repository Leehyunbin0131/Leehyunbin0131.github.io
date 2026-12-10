---
author: Hyunbin Lee
pubDatetime: 2026-12-10T09:00:00+09:00
title: "안녕하세요, 블로그를 시작합니다"
featured: true
tags:
  - blog
  - astro
description: "AstroPaper 기반 기술 블로그의 첫 글입니다. 코드 하이라이팅, KaTeX 수식, Mermaid 다이어그램, Giscus 댓글이 잘 동작하는지 확인합니다."
---

안녕하세요, **Hyunbin Lee**입니다. 이 블로그에는 개발하면서 배운 것들과 기술 노트를 정리할 예정입니다.

이 글은 블로그의 주요 기능이 제대로 동작하는지 확인하기 위한 첫 글입니다.

## 코드 블록

Python 예시입니다.

```python
def fibonacci(n: int) -> list[int]:
    """첫 n개의 피보나치 수를 반환합니다."""
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]


print(fibonacci(10))
```

C++ 예시입니다.

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums{3, 1, 4, 1, 5, 9};
    int sum = 0;
    for (int n : nums) sum += n;
    std::cout << "sum = " << sum << '\n';
    return 0;
}
```

## 수식 (KaTeX)

인라인 수식은 $E = mc^2$ 처럼 문장 안에 쓸 수 있고, 이차방정식의 근은 $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$ 입니다.

블록 수식은 다음과 같이 표시됩니다.

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

$$
\mathcal{L}(\theta) = -\frac{1}{N} \sum_{i=1}^{N} \left[ y_i \log \hat{y}_i + (1 - y_i) \log (1 - \hat{y}_i) \right]
$$

## 다이어그램 (Mermaid)

```mermaid
flowchart LR
    A[글 작성] --> B{git push}
    B --> C[GitHub Actions 빌드]
    C --> D[GitHub Pages 배포]
    D --> E((독자))
```

## 댓글 (Giscus)

아래 댓글 창은 GitHub Discussions와 연결되어 있습니다. GitHub 계정으로 로그인하면 댓글을 남길 수 있습니다.
