// Public content. Translation pairs are [Korean, English]. Dates are editorial, not inferred.
(() => {
  const career = {
    sl: {name:['SL Corporation','SL Corporation'], date:'2025.07 – 2026.12',
      role:['생산기술연구소 · FA팀','Production Technology Research Institute · FA Team']},
    automation: {name:['산업 자동화 기업','Industrial Automation Company'], date:'2020.10 – 2023.06',
      role:['개발팀 · 제어 소프트웨어 개발','Development Team · Controls Software Developer']},
    dgist: {name:['DGIST','DGIST'], date:['2027년 봄 입학 예정','Starting spring 2027'],
      role:['인공지능 전공 석사','M.S. in Artificial Intelligence'], upcoming:true},
    undergraduate: {name:['영남대학교','Yeungnam University'], date:'2018.03 – 2025.02',
      role:['정보통신공학 학사','Bachelor’s degree in Information and Communication Engineering']}
  };
  const questions = [
    [['PLC 프로그램 품질','PLC program quality'],
     ['PLC 코드와 설비 사양을 함께 보면 누락된 인터록을 더 정확히 찾을 수 있을까?', 'Could reviewing PLC code alongside equipment specifications help identify missing interlocks more accurately?']],
    [['가상 시운전','Virtual commissioning'],
     ['설비 사이에 신호가 늦게 전달될 때 공장 전체에 미치는 영향을 가상 환경에서 어떻게 확인할 수 있을까?', 'How could a virtual factory model show the effects of a delayed signal between machines?']],
    [['생산 스케줄링','Production scheduling'],
     ['설비 준비가 늦어지면 어떤 정보를 바탕으로 작업 순서를 바꿀지 판단할 수 있을까?', 'When a machine is late, what would help us decide whether to change the job sequence?']]
  ];
  const featuredIds = ['plc-ai','process','g90','water'];
  const historyIds = ['countryman','plc-ai','local-llm','vision','process','g90',
    'embedded','water','battery','viewer','smartfarm','journey'];
  const eras = [
    {id:'undergraduate', projects:['smartfarm','journey','battery']},
    {id:'automation', projects:['viewer','embedded','water']},
    {id:'sl', projects:['process','vision','g90','local-llm','countryman','plc-ai']}
  ];
  const records = [
    {
      id: "countryman",
      title: ["MINI 컨트리맨", "MINI Countryman"],
      label: ["램프 생산라인", "Lamp production line"],
      brief: ["MES 이력 추적 · 갭·단차 검사 설비 · 레이저 마킹", "MES traceability, gap and flush inspection, laser marking"],
      tasks: [
        ["라인 전체 MES 추적 항목 정리", "Organized traceability data for the production line"],
        ["I/O 매핑 및 협력사 협의", "Mapped I/O signals and coordinated with suppliers"],
        ["램프 갭·단차 검사 설비 담당", "Managed lamp gap and flush inspection equipment"],
        ["레이저 마킹 설정", "Configured laser marking"]
      ],
      when: ["2026년 말", "Late 2026"],
      flow: [["ID 확인", "갭·단차 측정", "마킹", "MES 기록"], ["Link ID", "Check gap & flush", "Mark part", "Log to MES"]],
      category: "industrial",
      stack: ["MES", "I/O", ["갭·단차 검사", "Gap & Flush"]],
    },
    {
      id: "plc-ai",
      title: ["PLC AI Studio", "PLC AI Studio"],
      label: ["사내 과제 · 단독 개발", "In-house project · Sole developer"],
      brief: ["PLC 코드 분석 · 래더 생성 · 품질 검사 도구 단독 개발", "Sole developer of PLC analysis, ladder generation and code review tools"],
      tasks: [
        ["협력사 납품 코드 검사 기준 수립", "Defined review criteria for supplier PLC code"],
        ["입출력 신호 및 제어 흐름 시각화", "Visualized I/O signals and control flow"],
        ["LLM 기반 래더 코드 생성·검사 도구 개발", "Built tools for LLM-assisted ladder logic generation and review"],
        ["일부 제어 로직 시뮬레이터 시험", "Tested selected logic in a simulator"]
      ],
      when: ["2026", "2026"],
      flow: [["출력 선택", "조건 추적", "수정안 검사", "변경 검토"], ["Select an output", "Trace conditions", "Check edits", "Review changes"]],
      category: "ai",
      stack: ["Python", ["PLC 래더 로직", "PLC ladder logic"], "XML", ["언어 모델", "Language models"]],
      shortTitle: ["PLC AI Studio", "PLC AI Studio"],
      note: ["래더 코드 품질 검사 도구 단독 개발", "Sole developer of a ladder code review tool"],
      extra: [["진행 상태", "Status", "최신 버전 검사 기능·성능 미평가 · 실설비 미적용", "Latest checks and performance not yet evaluated. No equipment deployment."]],
    },
    {
      id: "local-llm",
      title: ["Local LLM × LabVIEW", "Local LLM × LabVIEW"],
      label: ["소프트웨어 시제품", "Software prototype"],
      brief: ["한국어 명령 처리 · 모니터링 화면 연동", "Korean command processing and monitoring interface"],
      tasks: [
        ["한국어 텍스트·음성 명령 처리", "Processed spoken and written Korean commands"],
        ["Python 기반 명령 인자 검증", "Validated command arguments in Python"],
        ["LabVIEW 모니터링 화면 연동", "Connected commands to a LabVIEW monitoring interface"]
      ],
      when: ["2026", "2026"],
      flow: [["명령 입력", "로컬 해석", "입력 검증", "화면 갱신"], ["Enter a request", "Interpret it locally", "Check the inputs", "Update LabVIEW"]],
      category: "ai",
      stack: ["LabVIEW", "Python", ["로컬 LLM", "Local LLM"], "HTTP", "JSON"],
      extra: [["진행 상태", "Status", "시제품 개발 · 현장 미적용", "Prototype · No field deployment"]],
    },
    {
      id: "vision",
      title: ["Active Align 설비 개선", "Active Align Equipment"],
      label: ["자동차 조명", "Automotive lighting"],
      brief: ["로봇 티칭 · 비전 검사 설정 · MES 연동", "Robot teaching, vision inspection setup and MES integration"],
      tasks: [
        ["로봇 티칭 및 PLC 통신 연동", "Taught robot positions and integrated PLC communication"],
        ["LED·도포 팁 비전 검사 설정", "Configured vision inspection for LEDs and dispensing tips"],
        ["바코드 판독 PLC 로직 개발", "Developed PLC logic for barcode reading"],
        ["설비 상태 및 검사 결과 MES 연동", "Connected equipment status and inspection results to MES"]
      ],
      when: ["2026", "2026"],
      flow: [["부품 배치", "이미지 획득", "미세 정렬", "정렬 확인"], ["Place the part", "Capture an image", "Correct position", "Verify alignment"]],
      category: "industrial",
      stack: [["머신 비전", "Machine vision"], ["로봇 제어", "Robotics"], "PLC", "MES"],
      extra: [["참여 차종", "Models", "제네시스 G90·GV90·GV70, 기아 EV4", "Genesis G90, GV90 and GV70, Kia EV4"]],
    },
    {
      id: "process",
      title: ["도포 가변제어", "Variable Dispensing Control"],
      label: ["공정 개발", "Process development"],
      brief: ["설비 통신 구축 · 제어 로직 개발 및 시험", "PLC communication, control logic development and testing"],
      tasks: [
        ["도포 설비에 제어 부품 장착", "Installed control components on dispensing equipment"],
        ["이기종 PLC 통신 구성", "Connected PLCs from different vendors"],
        ["도포량 제어 로직 개발 및 반복 시험", "Developed and tested dispense control logic"]
      ],
      when: ["2026", "2026"],
      flow: [["경로 추종", "신호 확인", "도포량 조절", "응답 검증"], ["Follow the contour", "Read feedback", "Adjust flow", "Check the response"]],
      category: "industrial",
      stack: ["PLC", ["산업 통신", "Industrial communication"], ["피드백 제어", "Feedback control"]],
      shortTitle: ["도포 가변제어", "Dispensing Control"],
      note: ["이기종 PLC 연동 · 도포량 제어", "PLC integration and feedback control"],
      extra: [["진행 상태", "Status", "시험 완료 · 양산 미적용", "Testing complete · No production deployment"]],
    },
    {
      id: "g90",
      title: ["제네시스 G90·GV90 램프 조립", "Genesis G90 & GV90 Lamp Assembly"],
      label: ["자동차 조명", "Automotive lighting"],
      brief: ["로봇 티칭 주도 · 공정 조건 검증 · 양산 이관", "Led robot teaching, validated process settings and managed production handover"],
      tasks: [
        ["헤드램프 조립 설비 셋업", "Set up headlamp assembly equipment"],
        ["신규 공법에 맞춘 로봇 티칭 주도", "Led robot teaching for the new assembly process"],
        ["공정 조건 시험 및 검증", "Tested and validated process settings"],
        ["생산라인 양산 이관", "Handed the process over to production"]
      ],
      when: ["2025 – 2026", "2025 – 2026"],
      flow: [["설비 셋업", "조건 검토", "공정 검증", "양산 이관"], ["Set up equipment", "Review conditions", "Validate the process", "Hand over the line"]],
      category: "industrial",
      stack: [["로봇 제어", "Robotics"], "PLC", ["공정 검증", "Process validation"]],
      shortTitle: ["제네시스 G90·GV90", "Genesis G90 & GV90"],
      note: ["램프 조립 공정 개발 · 양산 이관", "Lamp assembly and production handover"],
      employment: "sl",
    },
    {
      id: "embedded",
      title: ["지거 염색기 HMI", "Jigger Dyeing Machine HMI"],
      label: ["산업 자동화", "Industrial automation"],
      brief: ["터치 HMI 개발 · PLC 통신 연동 · 납품", "Touch HMI development, PLC integration and delivery"],
      tasks: [
        ["Qt/QML 기반 터치 화면 개발", "Developed a touchscreen interface using Qt/QML"],
        ["원단별 염색 레시피·공정 편집 기능 구현", "Built recipe and process editing tools for different fabrics"],
        ["PLC 통신 연동 및 제품 납품", "Integrated the PLC and delivered the product"]
      ],
      when: ["2024.09 – 2025.03", "2024.09 – 2025.03"],
      flow: [["레시피 편집", "가열", "온도 유지", "냉각"], ["Edit a recipe", "Heat the bath", "Hold temperature", "Cool the bath"]],
      category: "industrial",
      stack: ["Qt", "QML", "C++", "PLC"],
      links: [[["기술 블로그", "Tech blog"], "https://fortex66.tistory.com/"]],
    },
    {
      id: "water",
      title: ["수처리 SCADA", "Water Treatment SCADA"],
      label: ["산업 자동화", "Industrial automation"],
      brief: ["웹 시스템 개발 총괄 · PLC 연동 · 납품 및 유지보수", "Web development lead, PLC integration, delivery and maintenance"],
      tasks: [
        ["웹 기반 원격 감시·제어 시스템 개발 총괄", "Led development of a web-based monitoring and control system"],
        ["PLC 통신 연동 및 운전 이력 조회 기능 구현", "Integrated PLC communication and built the operating history view"],
        ["서버 로그 기준 통신 재연결 시간 측정", "Measured reconnection times using server logs"],
        ["시스템 납품 및 유지보수", "Delivered and maintained the system"]
      ],
      when: ["2024.06 – 2024.09", "2024.06 – 2024.09"],
      flow: [["수위 확인", "펌프 선택", "명령 전송", "응답 확인"], ["Check tank levels", "Select a pump", "Send a command", "Verify feedback"]],
      category: "industrial",
      stack: ["Modbus TCP", "Node.js", "Socket.IO", "React", "Chart.js", "MySQL"],
      shortTitle: ["수처리 SCADA", "Water SCADA"],
      note: ["웹 시스템 개발 총괄 · 납품 및 유지보수", "Web development lead, delivery and maintenance"],
      links: [[["저장소", "Repository"], "https://github.com/fortex66/Water-Treatement-SCADA"], [["프로젝트 글", "Project story"], "https://fortex66.tistory.com/17"], [["공동 개발자 @seonghyeon0312", "Co-creator @seonghyeon0312"], "https://github.com/seonghyeon0312"]],
      extra: [["협업", "Team", "본인 포함 3명 · 제어반과 협력", "Team of three, in collaboration with the controls team"]],
    },
    {
      id: "battery",
      title: ["전기차 배터리 관리", "EV Battery Management"],
      label: ["종합설계", "Capstone project"],
      brief: ["배터리 계측 · 충전 제어 · 냉각 제어", "Battery monitoring, charge control and cooling"],
      tasks: [
        ["배터리 관리 보드 조립 및 센서 연결", "Assembled the battery monitoring board and wired sensors"],
        ["전압·전류·온도 모니터링 화면 개발", "Built a dashboard for voltage, current and temperature"],
        ["충전 및 냉각팬 제어 구현", "Implemented charging and fan control"]
      ],
      when: ["2023.09 – 2024.06", "2023.09 – 2024.06"],
      flow: [["셀 계측", "충전량 추정", "추이 표시", "팬 제어"], ["Read each cell", "Estimate charge", "Plot live trends", "Control the fan"]],
      category: "industrial",
      stack: [["18650 배터리 셀", "18650 cells"], "Raspberry Pi", "MOSFETs", "PWM"],
      links: [[["저장소", "Repository"], "https://github.com/fortex66/Lithium-Ion-Battery-Management-System"], [["프로젝트 글", "Project story"], "https://fortex66.tistory.com/15"]],
    },
    {
      id: "viewer",
      title: ["ForTex-Viewer 웹 버전", "ForTex-Viewer Web"],
      label: ["산업용 소프트웨어", "Industrial software"],
      brief: ["온도 원격 설정 · 실시간 그래프 · 이력 조회", "Temperature control, live charts and history"],
      tasks: [
        ["온도조절기와 PLC 통신 연동", "Connected a temperature controller to a PLC"],
        ["웹 기반 목표 온도 설정 및 실시간 추이 표시", "Built remote setpoint controls and live temperature charts"],
        ["측정 이력 저장 및 엑셀 내보내기 구현", "Implemented history logging and Excel export"]
      ],
      when: ["2024", "2024"],
      flow: [["온도 설정", "PLC 전송", "추이 확인", "이력 조회"], ["Set a target", "Send it via PLC", "Watch the trend", "Review a run"]],
      category: "software",
      stack: ["Omron E5CC", "LS PLC", "Modbus TCP", "Node.js", "React", "MySQL"],
      links: [[["저장소", "Repository"], "https://github.com/fortex66/ForTex-Viewer"]],
    },
    {
      id: "smartfarm",
      title: ["SmartFarm", "SmartFarm"],
      label: ["데이터베이스 팀 프로젝트", "Database team project"],
      brief: ["프로젝트 관리 · 로그인 및 판매자 기능 개발", "Project management, authentication and seller tools"],
      tasks: [
        ["프로젝트 일정 관리 및 역할 분담", "Managed the project schedule and team assignments"],
        ["로그인 기능 구현", "Implemented user login"],
        ["판매자용 상품·주문 관리 기능 개발", "Developed product and order management for sellers"]
      ],
      when: ["2023년 2학기", "Fall 2023"],
      flow: [["로그인", "상품 등록", "주문 접수", "판매 확인"], ["Sign in", "List produce", "Place an order", "Confirm the sale"]],
      category: "software",
      stack: ["PHP", "MySQL", "HTML"],
      links: [[["저장소", "Repository"], "https://github.com/fortex66/SmartFarm"], [["프로젝트 글", "Project story"], "https://fortex66.tistory.com/11"]],
    },
    {
      id: "journey",
      title: ["JourneyMate", "JourneyMate"],
      label: ["한이음 ICT 멘토링", "ICT mentoring project"],
      brief: ["React 기반 여행 커뮤니티 화면 개발", "React interfaces for a travel community"],
      tasks: [
        ["게시물 작성·수정 화면 개발", "Built post creation and editing screens"],
        ["사진 업로드 및 무한 스크롤 구현", "Implemented photo uploads and infinite scrolling"],
        ["그룹 채팅 UI 및 상태 관리", "Developed group chat UI and managed application state"]
      ],
      when: ["2023", "2023"],
      flow: [["게시물 작성", "사진 업로드", "피드 탐색", "그룹 채팅"], ["Create a post", "Upload photos", "Browse posts", "Group chat"]],
      category: "software",
      stack: ["React", "Kakao Maps", "Socket.IO", "Node.js", "Express"],
      links: [[["저장소", "Repository"], "https://github.com/fortex66/JourneyMate"], [["프로젝트 글", "Project story"], "https://fortex66.tistory.com/12"]],
    },
  ];
  const sceneIds = new Set(eras.flatMap(era => era.projects));
  function localize(lang) {
    const n = lang==='en' ? 1 : 0;
    const pick = value => Array.isArray(value) ? value[n] : value;
    const timeline = Object.fromEntries(Object.entries(career).map(([id,row]) =>
      [id, {...row, name:pick(row.name), date:pick(row.date), role:pick(row.role)}]));
    const projects = records.map(p => {
      const projectPeriod = pick(p.when);
      const meta = p.employment
        ? [[pick(['재직 기간','Employment']), 'SL · '+timeline[p.employment].date]]
        : [[pick(['시기','Period']), projectPeriod]];
      for (const row of p.extra || []) meta.push([row[n], row[n+2]]);
      return {
        id:p.id, title:pick(p.title), label:pick(p.label), projectPeriod, meta,
        category:p.category, tasks:p.tasks.map(pick), summary:pick(p.brief), caption:pick(p.brief),
        flow:pick(p.flow), stack:p.stack.map(pick), featured:featuredIds.includes(p.id),
        shortTitle:pick(p.shortTitle), note:pick(p.note), hasScene:sceneIds.has(p.id),
        links:(p.links || []).map(([label,url])=>({label:pick(label),url}))
      };
    });
    return {projects, timeline, questions:questions.map(q=>q.map(pick))};
  }
  window.portfolioData = {localize, eras, historyIds, featuredIds};
  window.portfolioProjects = localize('ko').projects;
})();
