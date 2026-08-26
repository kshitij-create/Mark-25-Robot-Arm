/*
 * Mark25 ESP32-S3 Serial Firmware
 *
 * Receives MOVE / EFFECTOR / GRIP / WAIT / HOME commands over USB serial
 * and drives the Mark25 robotic arm servos accordingly.
 * Responds with OK and EE: status lines.
 */

// Stubs for physical integration - commented per CRITICAL constraints
// Each must be blocking - not return until the physical move is actually complete -
// since the firmware sends OK the instant the function returns.

/*
 * hw_moveJoint
 * CRITICAL: Must be blocking — not return until the physical move is actually complete —
 * since the firmware sends OK the instant the function returns.
 */
void hw_moveJoint(int joint, int degrees) {
  // Real motor/servo integration goes here
}

/*
 * hw_gripper
 * CRITICAL: Must be blocking — not return until the physical move is actually complete —
 * since the firmware sends OK the instant the function returns.
 */
void hw_gripper(bool close) {
  // Real gripper motor integration goes here
}

/*
 * hw_homeAll
 * CRITICAL: Must be blocking — not return until the physical move is actually complete —
 * since the firmware sends OK the instant the function returns.
 */
void hw_homeAll() {
  // Real home sequencing goes here
}

/*
 * hw_setEffector
 * CRITICAL: Must be blocking — not return until the physical move is actually complete —
 * since the firmware sends OK the instant the function returns.
 */
void hw_setEffector(int id) {
  // Real physical effector setup goes here
}

/*
 * readEffectorIdFromHardware
 * Reads and returns the current physical end-effector ID from hardware pins or ADC.
 */
int readEffectorIdFromHardware() {
  // Real hardware pin/ADC reading goes here
  return 0; // Return current stub ID
}

int lastEffectorId = -1;

void setup() {
  Serial.begin(115200);
  while (!Serial) {
    ; // Wait for serial port to connect (needed for native USB)
  }
  
  // Perform initial home
  hw_homeAll();
  
  // Read and notify initial effector
  lastEffectorId = readEffectorIdFromHardware();
  Serial.print("EE:");
  Serial.println(lastEffectorId);
}

void loop() {
  // Periodic check for end-effector change
  int currentEffId = readEffectorIdFromHardware();
  if (currentEffId != lastEffectorId) {
    lastEffectorId = currentEffId;
    Serial.print("EE:");
    Serial.println(lastEffectorId);
  }

  // Parse serial commands
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    
    if (cmd.length() == 0) return;

    if (cmd.startsWith("MOVE,")) {
      // Format: MOVE,joint,degrees
      int firstComma = cmd.indexOf(',');
      int secondComma = cmd.indexOf(',', firstComma + 1);
      if (firstComma != -1 && secondComma != -1) {
        int joint = cmd.substring(firstComma + 1, secondComma).toInt();
        int degrees = cmd.substring(secondComma + 1).toInt();
        hw_moveJoint(joint, degrees);
      }
      Serial.println("OK");
    } 
    else if (cmd.startsWith("EFFECTOR,")) {
      // Format: EFFECTOR,id
      int comma = cmd.indexOf(',');
      if (comma != -1) {
        int id = cmd.substring(comma + 1).toInt();
        hw_setEffector(id);
      }
      Serial.println("OK");
    } 
    else if (cmd.startsWith("GRIP,")) {
      // Format: GRIP,open|close
      int comma = cmd.indexOf(',');
      if (comma != -1) {
        String state = cmd.substring(comma + 1);
        state.trim();
        hw_gripper(state == "close");
      }
      Serial.println("OK");
    } 
    else if (cmd.startsWith("WAIT,")) {
      // Format: WAIT,milliseconds
      int comma = cmd.indexOf(',');
      if (comma != -1) {
        long ms = cmd.substring(comma + 1).toInt();
        delay(ms);
      }
      Serial.println("OK");
    } 
    else if (cmd == "HOME") {
      hw_homeAll();
      Serial.println("OK");
    }
  }
}
