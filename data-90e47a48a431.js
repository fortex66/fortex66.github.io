// Public portfolio content. Keep work descriptions abstract and source-backed.
window.portfolioProjects = [
  {
    "id": "plc-ai",
    "title": "PLC AI Studio",
    "category": "ai",
    "label": "PLC ENGINEERING / APPLIED AI",
    "summary": "A PLC output won’t turn on. Which condition is holding it back?",
    "role": "PLC logic analysis and change validation",
    "stack": [
      "Python",
      "PLC ladder logic",
      "XML",
      "Language models"
    ],
    "flow": [
      "Select an output",
      "Trace conditions",
      "Check edits",
      "Review changes"
    ],
    "details": "I’m building PLC AI Studio to trace an output back to the contacts, timers and interlocks that drive it. Engineers can inspect the relevant ladder rungs, read an AI explanation and check proposed edits against fixed rules before approval.",
    "status": "In development · Private repository",
    "featured": true,
    "caption": "Trace output conditions and review proposed PLC changes."
  },
  {
    "id": "water",
    "projectPeriod": "2024.06 — 2024.09",
    "context": "Contract project commissioned by Industrial Automation Company",
    "title": "Water Treatment SCADA",
    "category": "industrial",
    "label": "PLANT OPERATIONS / SCADA",
    "summary": "I led the development of a web console for a factory’s water treatment system.",
    "role": "Project lead, system architecture and full-stack development",
    "stack": [
      "Modbus TCP",
      "Node.js",
      "Socket.IO",
      "React",
      "Chart.js",
      "MySQL"
    ],
    "flow": [
      "Check tank levels",
      "Select a pump",
      "Send a command",
      "Verify feedback"
    ],
    "details": "We connected the PLCs to a live process diagram. Operators can check tank levels, start a pump remotely and confirm its response on the same screen. They can also compare alarms with past readings and export the data as CSV.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/Water-Treatement-SCADA"
      },
      {
        "label": "Project story",
        "url": "https://fortex66.tistory.com/17"
      },
      {
        "label": "Co-creator @seonghyeon0312",
        "url": "https://github.com/seonghyeon0312"
      }
    ],
    "demo": "./imgs/water.gif",
    "featured": true,
    "caption": "Plant-wide water monitoring, remote pump control and alarm history."
  },
  {
    "id": "local-llm",
    "title": "Local LLM × LabVIEW",
    "category": "ai",
    "label": "FACTORY MONITORING / LOCAL AI",
    "summary": "I built a LabVIEW interface that lets operators review routes across the factory floor and update the map in Korean.",
    "role": "Floor monitoring and language model integration",
    "stack": [
      "LabVIEW",
      "Python",
      "Local LLM",
      "HTTP",
      "JSON"
    ],
    "flow": [
      "Enter a request",
      "Interpret it locally",
      "Check the inputs",
      "Update LabVIEW"
    ],
    "details": "An operator can report a change in a worker’s location, status or assignment in plain Korean. A local language model turns the request into a tool call. My integration checks the inputs before LabVIEW updates the display.",
    "caption": "Review factory routes and update worker information in Korean.",
    "status": "Private repository",
    "modelNote": "The floor plan and route are illustrative."
  },
  {
    "id": "process",
    "title": "Variable Control Technology Development",
    "category": "industrial",
    "label": "ROBOTICS / DISPENSING",
    "summary": "I developed controls that vary the dispensing rate as a robot follows a curved lamp housing.",
    "role": "Control design, equipment communication and validation",
    "stack": [
      "PLC",
      "Industrial communication",
      "Feedback control"
    ],
    "flow": [
      "Follow the contour",
      "Read feedback",
      "Adjust flow",
      "Check the response"
    ],
    "details": "I wrote the logic that adjusts flow based on equipment feedback, then tested how the controller and the dispensing equipment exchanged signals during a cycle.",
    "caption": "Variable dispensing along the curve of a lamp housing.",
    "modelNote": "The animation follows a simplified dispensing path."
  },
  {
    "id": "vision",
    "title": "Vision Robot Active Align",
    "category": "industrial",
    "label": "ROBOTICS / MACHINE VISION",
    "summary": "I integrated pick-and-place and precision optical alignment in a four-robot cell.",
    "role": "Robot integration, process improvement and MES connectivity",
    "stack": [
      "Machine vision",
      "Robotics",
      "PLC",
      "MES"
    ],
    "flow": [
      "Place the part",
      "Capture an image",
      "Correct position",
      "Verify alignment"
    ],
    "details": "After placement, the camera checks the part’s position. The robot makes a small correction and pauses for another image. I integrated this sequence with the handling robots and connected the cell to the production data system.",
    "caption": "Four robots use camera feedback to refine optical alignment.",
    "modelNote": "The target, focus score and offsets are simulated."
  },
  {
    "id": "g90",
    "title": "G90 · GV90 Manufacturing Process Development",
    "category": "industrial",
    "label": "AUTOMOTIVE LIGHTING / MANUFACTURING",
    "summary": "I helped develop the manufacturing processes for G90 and GV90 lamps.",
    "role": "Process development and commissioning support",
    "stack": [
      "Robotics",
      "PLC",
      "Process validation"
    ],
    "flow": [
      "Set up equipment",
      "Review conditions",
      "Validate the process",
      "Hand over the line"
    ],
    "details": "I helped set up the equipment, reviewed process conditions with the team and checked that each step worked as intended before production handover.",
    "caption": "Lamp manufacturing, from equipment setup to production handover.",
    "modelNote": "The lamps and fixtures are illustrative models."
  },
  {
    "id": "embedded",
    "title": "Industrial Embedded Controllers",
    "category": "industrial",
    "label": "INDUSTRIAL CONTROLS / TEXTILES",
    "summary": "I designed the controller board and wrote the software that replaced the HMI on a textile dyeing line.",
    "role": "Electronics design, embedded software and on-site deployment",
    "stack": [
      "ARM",
      "Embedded Linux",
      "C++",
      "Qt",
      "QML"
    ],
    "flow": [
      "Edit a recipe",
      "Heat the bath",
      "Hold temperature",
      "Cool the bath"
    ],
    "details": "I built a recipe editor so operators could define a dyeing cycle for each fabric on the machine itself. The controller reads the sensors and runs each stage of the selected recipe.",
    "links": [
      {
        "label": "Tech blog",
        "url": "https://fortex66.tistory.com/"
      }
    ],
    "demo": "./imgs/fortex_dif.gif",
    "caption": "A dedicated dyeing controller with recipes operators can edit."
  },
  {
    "id": "viewer",
    "projectPeriod": "2021",
    "context": "Industrial Automation Company",
    "title": "ForTex-Viewer",
    "category": "software",
    "label": "INDUSTRIAL SOFTWARE / TEMPERATURE",
    "summary": "ForTex-Viewer shows how closely the actual temperature follows the setpoint.",
    "role": "PLC communication, live charts and remote controls",
    "stack": [
      "Omron E5CC",
      "LS PLC",
      "Modbus TCP",
      "Node.js",
      "React",
      "MySQL"
    ],
    "flow": [
      "Set a target",
      "Send it via PLC",
      "Watch the trend",
      "Review a run"
    ],
    "details": "I connected an Omron controller to a web dashboard through an LS PLC. Operators can adjust the setpoint remotely and watch the temperature respond. The server logs a reading every ten seconds for historical charts and Excel export.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/ForTex-Viewer"
      }
    ],
    "caption": "Compare the setpoint with live temperature and review earlier runs."
  },
  {
    "id": "battery",
    "title": "EV Battery Management",
    "category": "industrial",
    "label": "EMBEDDED SYSTEMS / ENERGY",
    "summary": "I assembled and soldered a battery management board, then wrote the software to track each cell in real time.",
    "role": "Board assembly, sensor integration and control software",
    "stack": [
      "18650 cells",
      "Raspberry Pi",
      "MOSFETs",
      "PWM"
    ],
    "flow": [
      "Read each cell",
      "Estimate charge",
      "Plot live trends",
      "Control the fan"
    ],
    "details": "The dashboard plots voltage, current and temperature through each charge and discharge cycle. I estimated state of charge from voltage, added remote charging and discharging controls, and used PWM to regulate fan speed.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/Lithium-Ion-Battery-Management-System"
      },
      {
        "label": "Project story",
        "url": "https://fortex66.tistory.com/15"
      }
    ],
    "demo": "./imgs/battery.gif",
    "caption": "Live cell measurements, charge history and remote battery controls."
  },
  {
    "id": "journey",
    "title": "JourneyMate",
    "category": "software",
    "label": "TRAVEL / COMMUNITY",
    "summary": "JourneyMate helps travelers find a local festival and meet people who want to go.",
    "role": "React frontend development",
    "stack": [
      "React",
      "Kakao Maps",
      "Socket.IO",
      "Node.js",
      "Express"
    ],
    "flow": [
      "Find a festival",
      "Read local posts",
      "Join a trip",
      "Meet in chat"
    ],
    "details": "I worked on the React interface that puts festival listings and community posts on a map. Travelers can filter posts by tag, invite others to join a trip and work out the details in a live group chat.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/JourneyMate"
      },
      {
        "label": "Project story",
        "url": "https://fortex66.tistory.com/12"
      }
    ],
    "demo": "./imgs/ict.gif",
    "caption": "Explore nearby festivals and find travel companions in real time."
  },
  {
    "id": "smartfarm",
    "title": "SmartFarm",
    "category": "software",
    "label": "AGRICULTURE / MARKETPLACE",
    "summary": "I built a marketplace where growers can check their crops and sell directly to buyers.",
    "role": "Farm dashboard and buyer storefront",
    "stack": [
      "PHP",
      "MySQL",
      "HTML"
    ],
    "flow": [
      "Check a plot",
      "List produce",
      "Place an order",
      "Confirm the sale"
    ],
    "details": "The grower dashboard flags plots with watering, fan or heater faults and lets sellers manage listings and orders. I also built the storefront where buyers browse produce and fill their carts.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/SmartFarm"
      },
      {
        "label": "Project story",
        "url": "https://fortex66.tistory.com/11"
      }
    ],
    "demo": "./imgs/smart_farm.gif",
    "caption": "Plot alerts, produce listings and orders in one marketplace."
  }
];
