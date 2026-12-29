// Public portfolio content. Keep work descriptions abstract and source-backed.
window.portfolioProjects = [
  {
    "id": "plc-ai",
    "title": "PLC AI Studio",
    "category": "ai",
    "label": "AI-ASSISTED ENGINEERING",
    "summary": "An AI-assisted workspace for following signals through PLC programs and reviewing proposed changes.",
    "role": "PLC program modeling · Logic analysis · Validation workflow design",
    "stack": [
      "Python",
      "PLC",
      "XML",
      "Local LLM"
    ],
    "flow": [
      "Ladder logic",
      "Signal dependencies",
      "Rule checks",
      "Engineer review"
    ],
    "details": "I built tools to trace an output back to the contacts, timers and interlocks that determine its state. The workspace combines model-assisted explanations with rule checks so engineers can review changes before approval.",
    "status": "In development · Private repository",
    "featured": true,
    "caption": "PLC logic, signal tracing and change review."
  },
  {
    "id": "water",
    "projectPeriod": "2024.06 — 2024.09",
    "context": "Contract project commissioned by Industrial Automation Company",
    "title": "Water Treatment SCADA",
    "category": "industrial",
    "label": "CONNECTED INDUSTRIAL SYSTEMS",
    "summary": "A central SCADA console monitors treatment equipment and controls pumps across a factory.",
    "role": "Project lead · System architecture · Full-stack development",
    "stack": [
      "React",
      "Chart.js",
      "Node.js",
      "Socket.IO",
      "Modbus TCP",
      "MySQL"
    ],
    "flow": [
      "Plant sensors",
      "PLC and Modbus TCP",
      "Web SCADA",
      "Pump commands"
    ],
    "details": "We connected the plant PLCs to a live process diagram and remote controls. Operators could check levels, pump feedback and alarms, then review past readings or export the records as CSV. Built with seonghyeon0312.",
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
        "label": "Co-creator",
        "url": "https://github.com/seonghyeon0312"
      }
    ],
    "demo": "./imgs/water.gif",
    "featured": true,
    "caption": "Plant-wide water treatment and remote pump control."
  },
  {
    "id": "local-llm",
    "title": "Local LLM × LabVIEW",
    "category": "ai",
    "label": "LOCAL AI / TOOL INTEGRATION",
    "summary": "I connected a local language model to a LabVIEW floor plan so operators could trace movement between work areas.",
    "role": "Floor layout monitoring · Local LLM integration · LabVIEW tools",
    "stack": [
      "Python",
      "LabVIEW",
      "HTTP / JSON",
      "Tool calling"
    ],
    "flow": [
      "Operator question",
      "Local LLM",
      "Validated tool call",
      "LabVIEW floor map"
    ],
    "details": "Operators could ask about a location or movement through the factory. The local model translated the request into a tool call. The application checked its inputs and updated the LabVIEW display. The floor plan and path shown here are illustrative.",
    "caption": "Factory floor monitoring and route analysis.",
    "status": "Private repository"
  },
  {
    "id": "process",
    "title": "Variable Control Technology Development",
    "category": "industrial",
    "label": "PROCESS / CLOSED-LOOP CONTROL",
    "summary": "I developed dispensing controls for a robot that follows the curved edge of a lamp housing.",
    "role": "Control concept design · Industrial communication · Logic development and validation",
    "stack": [
      "PLC",
      "Industrial communication",
      "Feedback control"
    ],
    "flow": [
      "Robot dispensing",
      "Measurement",
      "Variable controller",
      "Equipment feedback"
    ],
    "details": "I wrote and tested the control logic that adjusts the dispensing rate and exchanges feedback with the equipment. The model follows a simplified housing contour, then lifts the nozzle for the return stroke.",
    "status": "Industrial project · Public overview",
    "caption": "Variable flow along a curved lamp housing."
  },
  {
    "id": "vision",
    "title": "Vision Robot Active Align",
    "category": "industrial",
    "label": "VISION / ROBOTICS / MES",
    "summary": "I integrated four robots in a cell that picks up small optical parts and aligns them using camera feedback.",
    "role": "Robot integration · Process improvement · Production data connectivity",
    "stack": [
      "Machine vision",
      "Robotics",
      "PLC",
      "MES"
    ],
    "flow": [
      "Pick and place",
      "Capture target",
      "Correct position",
      "Verify focus"
    ],
    "details": "The cell uses image feedback to position the lens over the sensor and check focus before locking the alignment. The same principle is used in semiconductor optical packaging. The enlarged target, focus score and micrometre offsets are simulated to show how feedback guides each adjustment.",
    "status": "Industrial project · Public overview",
    "caption": "Four robots, one lens and live optical feedback."
  },
  {
    "id": "g90",
    "title": "G90 · GV90 Manufacturing Process Development",
    "category": "industrial",
    "label": "AUTOMOTIVE / PROCESS ENGINEERING",
    "summary": "I worked on lamp manufacturing processes for the G90 and GV90 programs.",
    "role": "Equipment setup · Process review · Validation · Production handover",
    "stack": [
      "Robotics",
      "PLC",
      "Process engineering"
    ],
    "flow": [
      "Lamp fixture",
      "Robot positioning",
      "Optical inspection",
      "Production handover"
    ],
    "details": "I helped set up the equipment, review process conditions and validate the manufacturing steps before handover. The lamp models illustrate the dual-line lighting design and inspection process.",
    "status": "Industrial project · Public overview",
    "caption": "Automotive lamp process development."
  },
  {
    "id": "embedded",
    "title": "Industrial Embedded Controllers",
    "category": "industrial",
    "label": "EMBEDDED / C++ / QT",
    "summary": "I developed the board and software for a controller that replaced the HMI on a textile dyeing line.",
    "role": "Controller board design · Embedded software · On-site deployment",
    "stack": [
      "ARM",
      "Linux",
      "C++",
      "Qt / QML"
    ],
    "flow": [
      "Temperature sensor",
      "Custom board",
      "Control software",
      "Dye bath"
    ],
    "details": "Operators could build a dyeing recipe on the controller and adjust the cycle to suit the fabric. I designed the electronics and wrote the software that read the sensors and ran the process. The demo shows a heating, holding and cooling sequence.",
    "links": [
      {
        "label": "Tech blog",
        "url": "https://fortex66.tistory.com/"
      }
    ],
    "demo": "./imgs/fortex_dif.gif",
    "caption": "A dedicated controller for custom dyeing recipes."
  },
  {
    "id": "viewer",
    "projectPeriod": "2021",
    "context": "Industrial Automation Company",
    "title": "ForTex-Viewer",
    "category": "software",
    "label": "PLC / WEB / VISUALIZATION",
    "summary": "Operators compare measured temperature with the setpoint and adjust the controller remotely.",
    "role": "PLC communications · Web monitoring and remote control",
    "stack": [
      "LS PLC",
      "Omron E5CC",
      "Modbus TCP",
      "Node.js",
      "React"
    ],
    "flow": [
      "Omron E5CC",
      "LS PLC",
      "Modbus TCP",
      "Web controls"
    ],
    "details": "I connected the temperature controller to a web application through an LS PLC. Operators could change the setpoint, switch the controller on or off and check the response on a live trend. The server recorded a sample every ten seconds for historical review.",
    "links": [
      {
        "label": "Repository",
        "url": "https://github.com/fortex66/ForTex-Viewer"
      }
    ],
    "caption": "Live PLC temperatures and remote setpoints."
  },
  {
    "id": "battery",
    "title": "EV Battery Management",
    "category": "industrial",
    "label": "ENERGY / SENSORS / CONTROL",
    "summary": "I built and soldered the BMS board and wrote the monitoring and control software.",
    "role": "Board assembly and soldering · Sensor integration · Control software",
    "stack": [
      "18650 lithium-ion cells",
      "Raspberry Pi",
      "MOSFET",
      "Temperature and current sensors",
      "PWM"
    ],
    "flow": [
      "Cell measurements",
      "BMS board",
      "Remote charge or discharge",
      "PWM cooling"
    ],
    "details": "I measured voltage, current and temperature, estimated state of charge and plotted charging and discharging over time. The software tracks multiple cells in real time, supports remote charge and discharge commands and controls the cooling fan with PWM.",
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
    "caption": "A hand-built BMS with live cell readings and charge history."
  },
  {
    "id": "journey",
    "title": "JourneyMate",
    "category": "software",
    "label": "WEB / REAL-TIME COLLABORATION",
    "summary": "Discover local festivals, find companions in real time and share travel tips.",
    "role": "React web application development",
    "stack": [
      "React",
      "Real-time chat",
      "Web"
    ],
    "flow": [
      "Local festival",
      "Destination posts",
      "Open trip",
      "Join a group"
    ],
    "details": "I developed the web interface for a travel community. Visitors could explore local festivals, read posts about a destination and find people to travel with as groups formed in real time.",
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
    "caption": "Local festivals, travel groups and community posts."
  },
  {
    "id": "smartfarm",
    "title": "SmartFarm",
    "category": "software",
    "label": "WEB / TRADING PLATFORM",
    "summary": "Growers manage their crops and sell directly to buyers.",
    "role": "Grower tools and buyer marketplace",
    "stack": [
      "PHP",
      "MySQL",
      "HTML"
    ],
    "flow": [
      "Crop records",
      "Product listing",
      "Buyer order",
      "Seller confirmation"
    ],
    "details": "I built a marketplace with separate views for growers and buyers. Sellers could manage crops and offer their produce for sale. Buyers could browse the available produce and place orders.",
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
    "caption": "Crop management and a farm marketplace."
  }
];
