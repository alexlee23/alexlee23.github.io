/* 공학용 계산기(CASIO fx-570ES PLUS) 사용법. 항목을 추가하려면 같은 모양으로 넣으세요. */
window.ELEC_CALC = [
  {
    title: '1. DEG와 RAD (도와 라디안)',
    tag: '각도 모드',
    body: [
      '<b>DEG (Degree, 도)</b>: 한 바퀴를 360등분한 각도 단위(°). 화면 위에 <kbd>D</kbd>가 보입니다.',
      '<b>RAD (Radian, 라디안)</b>: 원의 반지름과 같은 길이의 호를 이룰 때의 중심각. <b>π rad = 180°</b>. 화면 위에 <kbd>R</kbd>가 보입니다.',
      '모드 바꾸기: <kbd>SHIFT</kbd> → <kbd>MODE</kbd>(SETUP) → <kbd>3</kbd> Deg / <kbd>4</kbd> Rad',
    ],
    tip: '부르는 말은 그대로 "도", "라디안"입니다.',
  },
  {
    title: '2. cos(π/3)과 cos(60°)가 다르게 나올 때',
    tag: '자주 하는 실수',
    body: [
      '둘 다 0.5가 나와야 하는데 π를 넣으면 0.99처럼 나오는 경우가 있습니다.',
      '이유: 계산기가 <b>DEG 모드</b>이면 π/3을 60°가 아니라 <b>약 1.047°</b>로 읽기 때문입니다.',
      '해결 1: π가 들어간 식은 <b>RAD 모드</b>로 바꿔 계산합니다. 끝나면 꼭 DEG로 되돌리세요.',
      '해결 2 (추천): 계산기는 <b>DEG로 고정</b>하고, 식의 π 자리에 <b>180</b>을 넣습니다. cos(π/3) → <kbd>cos</kbd> 180 ÷ 3 <kbd>=</kbd> → 0.5',
    ],
    tip: '시험장에서는 DEG 고정 + π 대신 180 넣기가 모드 실수를 가장 줄여 줍니다.',
  },
  {
    title: '3. 방금 계산한 식 다시 불러오기 (REPLAY)',
    tag: '단축키',
    body: [
      '상단 가운데 둥근 방향키(REPLAY)를 씁니다.',
      '<kbd>▲</kbd> / <kbd>▼</kbd>: 이전·다음 계산식과 결과를 불러옵니다.',
      '<kbd>◀</kbd> / <kbd>▶</kbd>: 불러온 식 안으로 커서를 넣어 숫자만 고친 뒤 <kbd>=</kbd>로 다시 계산합니다.',
    ],
    tip: '모드를 바꾸거나 초기화(CLR)하면 이력이 지워집니다.',
  },
  {
    title: '4. Ans와 메모리 (STO, A~F, M)',
    tag: '메모리',
    body: [
      '<b>Ans (Answer)</b>: 바로 앞 계산 결과. 답이 나온 뒤 <kbd>×</kbd> 2 <kbd>=</kbd> 처럼 연산 기호부터 누르면 자동으로 Ans × 2 가 됩니다.',
      '<b>저장 (STO)</b>: 화면에 값이 있을 때 <kbd>SHIFT</kbd> → <kbd>RCL</kbd>(STO) → <kbd>A</kbd>~<kbd>F</kbd>, <kbd>X</kbd>, <kbd>Y</kbd>, <kbd>M</kbd> 중 하나',
      '<b>불러오기</b>: <kbd>ALPHA</kbd> → 저장한 키 (예: ALPHA → A)',
      '활용: 리액턴스·임피던스 같은 중간값을 A, B에 저장해 두면 다시 칠 때 생기는 오타를 줄일 수 있습니다.',
    ],
    tip: '초기화(SHIFT → 9 CLR)하면 저장값도 지워집니다.',
  },
  {
    title: '5. 복소수(임피던스) 계산',
    tag: '회로이론',
    body: [
      '<b>모드 바꾸기</b>: <kbd>MODE</kbd> → <kbd>2</kbd> (CMPLX). 화면에 CMPLX가 뜹니다.',
      '<b>허수 j 입력</b>: <kbd>ENG</kbd> 키 (화면에는 i로 표시). 예) Z = 3 + j4 → 3 <kbd>+</kbd> 4 <kbd>ENG</kbd>',
      '<b>병렬 임피던스</b>: (Z<sub>1</sub><sup>−1</sup> + Z<sub>2</sub><sup>−1</sup>)<sup>−1</sup> 처럼 괄호와 <kbd>x⁻¹</kbd> 키로 입력합니다.',
      '<b>크기·각도로 바꾸기</b>: 결과가 나온 뒤 <kbd>SHIFT</kbd> → <kbd>2</kbd> → <kbd>3</kbd> (▶r∠θ) → <kbd>=</kbd> → "크기∠각도" 모양으로 나옵니다.',
      '<b>크기만 보기</b>: <kbd>SHIFT</kbd> → <kbd>hyp</kbd> (Abs) → 식 입력 → <kbd>=</kbd>',
      '<b>크기·각도로 입력하기</b>: 크기 → <kbd>SHIFT</kbd> → <kbd>(−)</kbd> (∠) → 각도. 예) 10∠30°',
    ],
    tip: '각도를 도(°)로 보려면 DEG 상태인지 먼저 확인하세요. 복소수 계산이 끝나면 MODE → 1 (COMP)로 돌아가는 것을 권합니다.',
  },
];
