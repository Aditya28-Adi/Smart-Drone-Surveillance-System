# 🚁 Smart Drone Surveillance System with Restricted Area Avoidance

### GPS-Based Geofencing and Autonomous Drone Safety System

## 📌 Project Overview

The Smart Drone Surveillance System with Restricted Area Avoidance is an IoT-based drone surveillance solution designed to improve aerial monitoring and prevent unauthorized drone entry into predefined restricted geographical zones.

The system integrates GPS-based positioning, polygonal geofencing, and automated safety mechanisms to monitor drone movement and identify potential restricted-area violations.

Using the Google Maps API, geographical boundaries are defined as polygonal restricted zones. The system continuously monitors the drone's GPS position and executes safety responses when it approaches a restricted boundary.

An alert mechanism and Return-to-Launch (RTL) functionality are implemented to enhance flight safety and prevent unauthorized entry into restricted areas.

## 🎯 Project Objectives

- Develop an intelligent drone surveillance system.
- Implement GPS-based geographical boundary monitoring.
- Define restricted geographical zones using polygonal geofencing.
- Detect potential restricted-area violations.
- Implement automated safety responses to prevent unauthorized drone entry.
- Improve drone navigation safety and surveillance capabilities.

## ✨ Key Features

### 1. GPS-Based Location Tracking
- Monitor the drone's geographical position using GPS.
- Track drone movement relative to predefined restricted zones.
- Use geographical coordinates for boundary detection.

### 2. Polygonal Geofencing
- Define restricted geographical areas using polygonal boundaries.
- Integrate Google Maps API for geographical zone configuration.
- Monitor the drone's position relative to restricted-area boundaries.
- Detect potential entry into designated restricted zones.

### 3. Restricted Area Avoidance
- Continuously evaluate the drone's position against predefined geographical boundaries.
- Detect when the drone approaches a restricted zone.
- Configure alert and Return-to-Launch responses approximately 10 metres before the restricted boundary.

### 4. Automated Return-to-Launch (RTL)
- Trigger alerts when restricted-area violations are detected.
- Initiate the Return-to-Launch safety mechanism.
- Prevent unauthorized drone entry into designated zones.

### 5. Aerial Surveillance
- Incorporate a physical quadcopter prototype.
- Integrate GPS-based positioning and flight-control capabilities.
- Support aerial monitoring and surveillance applications.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Geofencing | Google Maps API |
| Flight Control | ArduPilot |
| Ground Control Station | Mission Planner |
| Positioning | GPS (M8N module) |
| Programming | C++ / Python |
| Hardware | Quadcopter, GPS module, flight controller |
| Development Tools | VS Code, Arduino IDE |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

The system follows a workflow involving geographical boundary configuration, GPS-based position monitoring, restricted-area detection, and automated safety responses.

```text
       Google Maps API
              |
              v
    Define Restricted Zones
       (Polygonal Areas)
              |
              v
       GPS Positioning
              |
              v
    Monitor Drone Location
              |
              v
    Geofencing / Boundary
          Detection
              |
              v
     Restricted Boundary
       Approaching?
              |
        +-----+-----+
        |           |
       No          Yes
        |           |
        v           v
   Continue      Trigger Alert
    Flight           |
                     v
                Activate RTL
                     |
                     v
              Return to Launch
```

## ⚙️ Working Methodology

1. **Geographical Zone Configuration:** Define restricted geographical regions using polygonal boundaries through the Google Maps API.

2. **GPS Position Acquisition:** Obtain the drone's geographical coordinates through its GPS module.

3. **Position Monitoring:** Continuously monitor the drone's position relative to predefined restricted zones.

4. **Boundary Detection:** Identify when the drone approaches a restricted geographical boundary.

5. **Safety Response:** Trigger an alert and initiate the Return-to-Launch mechanism approximately 10 metres before the restricted boundary.

6. **Safe Navigation:** Prevent the drone from entering the designated restricted geographical region.

## 📸 Project Screenshots

### 1. Geofencing and Flight Plan Configuration

Mission Planner flight-plan interface showing geographical waypoints and polygonal boundary configuration for restricted-area monitoring.

![image alt](https://github.com/Aditya28-Adi/Smart-Drone-Surveillance-System/blob/7b7514d90b0543dce5f843de6c03ea66da2ab128/Screenshots/Geofencing%20and%20Flight%20Plan%20Configuration.jpeg)

### 2. Drone Flight Monitoring

Mission Planner interface displaying flight telemetry, altitude, airspeed, battery information, and geographical flight-plan visualization.

![image alt](https://github.com/Aditya28-Adi/Smart-Drone-Surveillance-System/blob/1119ad58c2588448e80e15a04aaf0e9d0af7c405/Screenshots/Mission%20Planner%20%E2%80%93%20Flight%20Monitoring.jpg)

### 3. Hardware Implementation

Physical quadcopter prototype integrated with GPS and flight-control components for implementing the surveillance and restricted-area avoidance system.

![image alt]([screenshots/drone-hardware.jpeg](https://github.com/Aditya28-Adi/Smart-Drone-Surveillance-System/blob/63e490eb7e7457b52382a8138bd6f5969256c829/Screenshots/Actual%20Drone%20Hardware.jpeg))

## 🎥 Project Demonstration

Watch the project demonstration to see the physical drone prototype and its flight operation.

**Drone Demonstration Video:**

![image alt](https://github.com/Aditya28-Adi/Smart-Drone-Surveillance-System/blob/bed1a26b17097e213f15842a4b917fc68672dccb/Screenshots/Project%20Demonstration.mp4)

## 🔬 Project Implementation

The primary implementation focuses on GPS-based geofencing and restricted-area avoidance.

The geofencing logic uses polygonal geographical boundaries to identify restricted zones. The drone's current GPS coordinates are monitored against these boundaries, allowing the system to identify potential restricted-area violations.

A safety mechanism is configured to trigger an alert and Return-to-Launch response approximately 10 metres before the restricted boundary.

## 📄 Research Publication

**Research Paper:** Smart Drone Surveillance with Restricted Area Avoidance

- Journal: International Journal of Scientific Research in Engineering and Management (IJSREM)
- Publication: February 2026

**Publication Link:** [Read Research Paper](https://ijsrem.com/download/smart-drone-surveillance-with-restricted-area-avoidance)

## 🚀 Future Enhancements

- AI-based object detection and recognition.
- Advanced autonomous navigation and obstacle avoidance.
- Real-time surveillance dashboard.
- Improved GPS accuracy and positioning reliability.
- Multi-drone coordination and monitoring.
- Enhanced geofencing algorithms for complex geographical boundaries.

## 👨‍💻 Contributors

**Aditya Yogesh Kedar**

Computer Engineering | Software Developer

GitHub: [Aditya28-Adi](https://github.com/Aditya28-Adi)

---

⭐ If you find this project interesting, consider giving the repository a star!
