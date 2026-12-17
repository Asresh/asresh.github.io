/* Three guided stops per demonstration. Coordinates are on the model, not the screen. */
(function () {
  'use strict';
  const guides = window.ProjectGuides;
  const verify = (name, ...steps) => { guides['verification:' + name] = steps; };
  const arch = (name, ...steps) => { guides['comparch:' + name] = steps; };

  verify('UVM SIMT Reconvergence-Stack Verification',
    ['Save a split', -1.42,1.7,0, 'When GPU threads take different paths, the green stack saves who went where.'],
    ['Trace both paths', 0,1.81,1.32, 'The test follows both groups and predicts where they should rejoin.'],
    ['Check the copy', 1.42,1.7,0, 'The gold stack catches a missing group or a return to the wrong instruction.']);

  verify('BBO Top-of-Book Reduction-Tree',
    ['Bids and offers', -1.97,.75,-.79, 'The green row seeks the highest bid. The gold row seeks the lowest offer.'],
    ['Compare pairs', 1.69,1.16,.79, 'Each pair sends just its better price up to the next round.'],
    ['Check the winner', 0,2.28,-.79, 'Two bids tie at 99. The test checks that the lower input number wins.']);

  verify('Bitonic Sorting-Network Verification',
    ['3, 1, 4, 2', -2.01,1.3,0, 'Four heights stand for four numbers arriving together.'],
    ['Swap pairs', 0,1.67,-.32, 'Follow each color as pairs exchange places along the crossing wires.'],
    ['Check 1, 2, 3, 4', 2.01,1.48,.64, 'A separate sort catches wrong values. A timer catches late results.']);

  verify('Parallel Prefix-Sum (Scan) Verification',
    ['Eight inputs', -2.11,.55,-.04, 'Feed eight ones into the bottom row. Each column needs a running total.'],
    ['Add in parallel', .31,1.99,-1.1, 'Each level reaches twice as far back, first one place, then two, then four.'],
    ['Check 1 to 8', 2.11,1.46,.94, 'The front bars should match a simple count from 1 to 8, with no gaps.']);

  verify('Bank-Conflict Serializer Verification',
    ['Eight requests', -1.91,.72,1.13, 'Each front block asks for a word from the memory bank of the same color.'],
    ['Three want gold', .54,1.42,-.42, 'Three requests for different words reach the gold bank. They need turns.'],
    ['Check each turn', 1.71,1.93,-1.08, 'The test checks that no bank accepts two different words in a single turn.']);

  verify('Memory-Coalescing Unit Verification',
    ['Eight addresses', -1.92,.72,1.13, 'Eight GPU lanes ask for data. Several addresses share a block of memory.'],
    ['Group by block', -.35,1.35,.12, 'Matching colors travel together. Here eight reads need just two blocks.'],
    ['Count each lane', 1.14,1.91,-1.08, 'The test checks that every lane belongs to exactly one request.']);

  verify('Tensor-Core MAC Verification',
    ['Multiply 3 × 4', -1.94,1.3,0, 'Three columns face four. Multiplying those counts gives 12.'],
    ['Add 2', 0,2.18,0, 'Add 12 to the running total of 2, shown by the two gold lights.'],
    ['Check for 14', 0,.84,.86, 'All 14 lights should now be on. The test also checks signed inputs.']);

  arch('Reorder Buffer — Precise Out-of-Order',
    ['Reserve A then B', -1.97,1,0, 'A takes the slot with one stripe. Next, B takes the slot with two stripes.'],
    ['B finishes first', 0,1.78,0, 'B turns purple first. Its result must wait for the older instruction A.'],
    ['Apply A then B', 1.97,1,0, 'The purple hand releases the results in order, A first and then B.']);

  arch('Output-Stationary Systolic Array',
    ['Feed rows', -2.12,1.13,.5, 'Values from the first matrix travel across the rows.'],
    ['Feed columns', .83,1.13,-1.45, 'The second matrix flows down the columns, timed to meet the first.'],
    ['Keep each sum', 1.83,1.24,1.22, 'Each tile multiplies pairs and adds them to its own result, which stays put.']);

  arch('SIMT Reconvergence (PDOM) Stack',
    ['Split the group', -1.88,.41,1.22, 'Some GPU threads take one branch while the others wait.'],
    ['Save their turn', 0,1.84,0, 'Each layer saves a group of threads and the instruction where it resumes.'],
    ['Rejoin', 1.88,.41,1.22, 'After both paths finish, the threads run together again.']);

  arch('GPU Memory-Coalescing Unit',
    ['Eight reads', -1.95,.74,1.13, 'Each front tile represents a GPU lane asking for a piece of data.'],
    ['Find neighbors', -.27,1.25,.16, 'Addresses in the same memory block share one color and one request.'],
    ['Two transfers', 1.14,1.76,-1.08, 'Fetching two blocks supplies all eight lanes in this example.']);

  arch('Shared-Memory Bank-Conflict Serializer',
    ['Ask together', -1.95,.7,1.13, 'Each lane sends its address to one of four memory banks.'],
    ['Share a bank', .57,1.39,-.42, 'Three gold lanes want different words from the same bank.'],
    ['Take turns', 1.71,1.79,-1.08, 'Busy banks serve one word at a time while other banks work independently.']);

  arch('Single-Cycle RV32I Core',
    ['Read an ADD', -2.1,.92,0, 'The processor reads one instruction, such as adding two registers.'],
    ['Compute 3 + 4', -.58,1.82,-.25, 'The decoder selects addition and the arithmetic unit produces 7.'],
    ['Store 7', 2.1,.92,0, 'The result reaches its destination register in that same clock cycle.']);

  arch('Store Buffer + Store-to-Load Forwarding',
    ['Write 9', -1.98,.79,0, 'A write of 9 to address A waits in the queue before reaching memory.'],
    ['Read A early', 0,1.96,0, 'A later read of A finds the newest matching write still in the queue.'],
    ['Get 9 directly', 1.98,.79,0, 'The upper path delivers 9 immediately, bypassing the older value in memory.']);

  arch('Fully-Associative TLB (True-LRU)',
    ['Look up a page', -1.79,1.29,-1.28, 'A program gives a page number. The hardware searches all stored mappings.'],
    ['Update ages', 0,1.06,.16, 'A hit returns the physical page and marks that mapping as most recent.'],
    ['Replace oldest', 1.79,.82,1.29, 'If the table is full, the next new mapping replaces the least recently used.']);

  arch('Write-Back / Write-Allocate Data Cache',
    ['Change a copy', -1.18,1.27,-.26, 'A write changes the cached copy first. Main memory still holds the old data.'],
    ['Save on eviction', 0,1.94,-.24, 'A different address needs this slot, so the cache saves the changed data.'],
    ['Fill the slot', 1.18,1.27,-.26, 'The incoming block can now take the slot and accept the new write.']);

  arch('Argmax / Argmin Reduction Tree',
    ['Eight values', -1.97,.69,0, 'Each column has a value and an input number. Here we want the largest.'],
    ['Keep the better', 1.13,1.7,0, 'Compare pairs in parallel. Only each winner and its number move upward.'],
    ['Return both', 0,2.26,0, 'The top node reports the best value and which input supplied it.']);

  arch('Systolic Priority Queue (min-heap)',
    ['Insert 5', .273,2.24,0, 'The gold item has priority 5. Each mark on a column counts as one unit.'],
    ['Make a gap', .82,1.36,0, 'The queue compares priorities in parallel and makes space between 4 and 6.'],
    ['Smallest first', -1.77,.92,0, 'The smallest priority, 1, moves out first. Ties go in arrival order.']);

  arch('Dual-Mode CORDIC Engine',
    ['Set an angle', -1.28,1.32,0, 'In rotation mode, choose a target angle for the left arrow.'],
    ['Turn in steps', 1.28,1.32,0, 'Small turns use shifts and additions. Reverse the process to find an angle.'],
    ['Read the waves', 0,.78,1.19, 'The tip of a turning unit arrow traces cosine across and sine up and down.']);

  arch('Pipelined Bitonic Sorting Network',
    ['Start mixed', -1.91,1.29,-1.15, 'The back row starts with 3, 1, 4 and 2. Height represents value.'],
    ['Compare and swap', 0,1.54,0, 'First sort pairs in opposite directions. Then compare across the two halves.'],
    ['Read 1, 2, 3, 4', 1.91,1.64,1.15, 'The last swaps leave the front row in increasing order.']);

  arch('Kogge-Stone Prefix-Sum (Scan)',
    ['Start with ones', -2.11,.47,-.04, 'Each column starts at one and needs the sum through its position.'],
    ['Double the reach', .31,2.01,-1.1, 'The wires bring in totals from one, two and then four places to the left.'],
    ['Read 1 to 8', 2.11,1.42,.95, 'The front bars show all eight running totals from just three rounds.']);

  verify('UVM RAL Register Model',
    ['Write a bit', -2.06,1.09,0, 'Try writing a 1 to a status bit that clears when written.'],
    ['Predict a zero', 0,2.16,0, 'The reference copy applies the rule and expects the bit to turn off.'],
    ['Read it back', 2.06,1.09,0, 'Reading a 1 back exposes a missed clear or a wrong prediction.']);

  verify('Async-FIFO CDC Verification',
    ['Write A, B, C', -1.66,1.83,-.79, 'The left clock puts three items into a queue.'],
    ['Cross clocks', 0,.98,.62, 'The reader runs at a different speed, so the queue may fill or empty.'],
    ['Check A, B, C', 1.66,1.83,-.79, 'The test flags a missing, repeated or reordered item on the other clock.']);

  verify('AXI4-Lite Register-Block Verification',
    ['Send a write', -2.06,1.1,-.85, 'The address and the value can reach a register at different times.'],
    ['Wait for both', 0,1.29,0, 'The register should update only after the device accepts both parts.'],
    ['Check the reply', 2.06,1.09,0, 'The test catches an early reply or a value written to the wrong address.']);

  verify('SPI Master Verification',
    ['Send a byte', -1.97,1.27,0, 'The controller sends eight bits and supplies the clock.'],
    ['Trade bits', 0,1.98,-.85, 'Each clock pulse can carry one bit in each direction.'],
    ['Check all modes', 1.97,1.27,0, 'Four clock settings expose bits read on the wrong edge or in the wrong order.']);

  verify('AXI4-Stream Skid-Buffer Verification',
    ['Data arrives', -1.37,.93,0, 'A new item is already moving when the receiver stops.'],
    ['Catch one more', 0,1.77,0, 'The extra slot holds that item while the pause reaches the sender.'],
    ['Resume in order', 1.37,.93,0, 'On restart, the test checks that every accepted item comes out exactly once.']);

  verify('Packet-Router Verification',
    ['Read the address', -1.99,.96,0, 'Send a packet addressed to one of the four outputs.'],
    ['Hold if busy', 0,1.53,0, 'When its destination is full, the router must keep that packet safe.'],
    ['Check the port', 1.99,.96,.34, 'Each output has its own expected list to catch misrouted or lost packets.']);

  verify('APB4 Register-File Verification',
    ['Choose a byte', -2.06,1.07,-.43, 'A write selects one byte inside a larger register.'],
    ['Keep the rest', 0,1.35,0, 'A reference copy changes just that byte and preserves its neighbors.'],
    ['Compare bytes', 2.06,1.07,-.43, 'Reading back the whole register reveals any unintended overwrite.']);

  verify('Round-Robin Arbiter Verification',
    ['All ask at once', -2.04,.91,0, 'Several devices request the same resource and keep asking.'],
    ['Rotate priority', 0,1.34,0, 'After a grant, a reference pointer predicts which device gets the next turn.'],
    ['Watch for skips', 2.04,.91,0, 'The test flags two winners at once or a waiting device passed over unfairly.']);

  verify('Sequential Divider Verification',
    ['Divide 17 by 5', -1.77,1.11,0, 'Feed 17 and 5 into a divider that works through one step at a time.'],
    ['3 with 2 left', 0,1.68,0, 'Three groups of five fit. Two remain.'],
    ['Check both', 1.77,1.11,0, 'The test catches a wrong quotient or remainder and also tries zero divisors.']);

  verify('ALU Functional-Coverage Verification',
    ['Pick subtraction', -1.77,1.1,0, 'Select one of eight operations and try subtracting a number from itself.'],
    ['Expected zero', 0,1.72,0, 'The arithmetic unit should report zero and switch on its zero flag.'],
    ['Check the flags', .53,.92,1.14, 'The test checks each result and records which operations exercised each flag.']);

  verify('UART Verification Environment',
    ['Start a byte', -1.97,1.32,0, 'A start bit tells the receiver when to begin reading a byte.'],
    ['Sample the bits', 0,1.95,-.57, 'A monitor rebuilds the byte from timed samples at the selected speed.'],
    ['Check the frame', 1.97,1.32,0, 'The test catches a wrong byte or missing start and stop bits.']);

  verify('Constrained-Random FIFO Scoreboard',
    ['Random writes', -1.96,.85,.62, 'Vary the timing of writes and reads, even near full and empty.'],
    ['Keep a copy', 0,1.96,-.62, 'A second queue records each accepted item in arrival order.'],
    ['Compare heads', 1.96,.85,.62, 'The next read must match the oldest item still in the reference queue.']);

  verify('UVM Pre-Trade Risk-Check Gate ("Fat-Finger" Order-Validation Gateway) Verification',
    ['Try 101 shares', -1.83,.6,0, 'Set a sample limit of 100 shares, then submit an order for 101.'],
    ['Stop the order', 0,1.98,0, 'The red order exceeds the limit and must leave the trading path.'],
    ['Check both sides', 1.83,.6,0, 'The test catches an oversized order slipping through or a valid one blocked.']);

  verify('UVM Market-Data Sequence Gap Detector & Duplicate Suppressor Verification',
    ['Skip 8, repeat 9', -1.89,.97,.71, 'Updates arrive with sequence numbers. This stream skips 8 and repeats 9.'],
    ['Spot the gap', 0,1.45,.71, 'The detector should flag the jump from 7 to 9.'],
    ['Drop the repeat', 1.89,.92,-.71, 'The test checks that the gap is reported and the duplicate cannot pass.']);

  verify('UVM Token-Bucket Order-Rate Limiter ("Exchange Gateway Throttle") Verification',
    ['Add tokens', 0,1.92,0, 'Each token grants permission to send one order. Tokens refill over time.'],
    ['Spend one', -1.83,.98,.51, 'An accepted order uses a token, so a burst can empty the bucket.'],
    ['Test the limit', 2.04,.98,0, 'The test catches an order accepted while the bucket is empty.']);

  verify('UVM Streaming CRC-32 (Ethernet FCS) Generator/Checker Verification',
    ['Feed bytes', -1.68,1.24,0, 'A frame enters one byte at a time. Each byte changes the running checksum.'],
    ['Flip one bit', 0,1.34,0, 'Change one transmitted bit without changing the original checksum.'],
    ['Expect an error', 1.68,1.24,0, 'The test catches a missed error and checks the checksum on clean frames.']);

  verify('UVM SECDED (72,64) Extended-Hamming ECC Encoder/Decoder Verification',
    ['64 + 8 bits', -1.68,1.24,0, 'Eight extra check bits protect 64 data bits.'],
    ['Inject a fault', 0,1.34,0, 'Flip one bit in the protected word, then try two in another word.'],
    ['Check recovery', 1.68,1.24,0, 'The test expects one error corrected and two errors reported.']);

  verify('UVM Rotation-Mode CORDIC (Hardware sin/cos & Vector Rotator) Verification',
    ['Pick 90°', -1.12,1.32,0, 'Ask for a quarter turn from an arrow pointing right.'],
    ['Turn the arrow', 0,2.41,0, 'Small rotations should leave the arrow pointing almost straight up.'],
    ['Check 0 and 1', 1.7,.87,1.19, 'The test checks cosine near zero and sine near one, allowing for rounding.']);

  verify('UVM I²C Master Controller Verification',
    ['Address a sensor', -1.97,1.28,0, 'The controller names a device using a shared data wire and a clock wire.'],
    ['Wait for a reply', 0,1.98,-.57, 'On the ninth clock, the receiver can pull the data wire low to acknowledge.'],
    ['Test no reply', 1.97,1.28,0, 'The test checks that a silent device is never mistaken for a successful write.']);

  verify('UVM Self-Synchronizing Scrambler/Descrambler (10GBASE-R PCS) Verification',
    ['Send repeats', -1.68,1.22,0, 'Start with a repeating pattern that would make the link hard to clock.'],
    ['Mix the bits', 0,1.83,0, 'The scrambler combines new bits with earlier bits to break up long runs.'],
    ['Undo the mix', 1.68,1.22,0, 'After synchronization, the test checks that the original pattern returns.']);

  verify('UVM IEEE-754 binary32 Floating-Point Adder/Subtractor Verification',
    ['Add 1.5 and 2', -1.77,1.19,0, 'The inputs store a sign, an exponent and the significant digits separately.'],
    ['Align and add', 0,1.67,0, 'Match the exponents before adding the digits and rounding the result.'],
    ['Check for 3.5', 1.77,1.19,0, 'A reference answer catches wrong signs, lost precision or incorrect rounding.']);

  verify('UVM 8b/10b Line-Code Encoder/Decoder Verification',
    ['Start with 8', -1.68,1.24,0, 'Each byte starts as eight data bits.'],
    ['Send 10 bits', 0,1.87,0, 'Ten-bit codes keep the numbers of ones and zeros in balance over time.'],
    ['Get 8 back', 1.68,1.24,0, 'The test expects valid codes to return the byte and bad codes to raise errors.']);

  verify('UVM IEEE 1149.1 JTAG TAP Controller Verification',
    ['Select a test', -2.04,.93,0, 'A sequence of control bits steers the chip into a test mode.'],
    ['Shift bits', 0,1.36,0, 'The scan path shifts data in and results out with each clock pulse.'],
    ['Check the exit', 2.04,.93,0, 'The test catches a wrong state transition or a shifted bit in the wrong place.']);

  verify('UVM Write-Back / Write-Allocate Cache Controller Verification',
    ['Write a new 7', -1.18,1.29,-.26, 'A cached value changes to 7 while main memory still holds its old value.'],
    ['Force eviction', 0,1.96,-.24, 'Access another block that needs the same cache slot.'],
    ['Check memory', 1.18,1.29,-.26, 'The test catches a lost write if the old block leaves before 7 is saved.']);

  verify('UVM MESI Snooping Cache-Coherence Verification',
    ['Two copies', -2.03,1.15,-.67, 'Two cores read the same memory location and keep copies in their caches.'],
    ['One core writes', 0,1.54,0, 'A write requests ownership and tells the other cache to drop its old copy.'],
    ['Reject stale data', 2.03,1.15,.67, 'The test catches the second core reading the old value after the write.']);

  verify('UVM NoC Router Verification',
    ['Three senders', -1.99,.96,0, 'Three sources send packets, sometimes requesting the same exit.'],
    ['Choose a winner', 0,1.57,0, 'Each output takes turns serving the inputs that want it.'],
    ['Check delivery', 1.99,.96,0, 'A separate list per output reveals dropped, duplicated or misrouted packets.']);

  verify('UVM Instruction-TLB Verification',
    ['Ask to run code', -1.78,1.21,0, 'The processor asks where to fetch an instruction on a virtual page.'],
    ['Check permission', 0,1.57,0, 'Even if the address matches, the page must allow instructions to run.'],
    ['Test a denial', 1.78,1.39,0, 'The test catches a fetch allowed on a page marked non-executable.']);

  verify('UVM PCIe-Style Replay Buffer Verification',
    ['Save copies', -2.04,.95,0, 'Keep sent packets in a ring until the receiver confirms their arrival.'],
    ['Request a retry', 0,1.34,0, 'A receiver asks for packet 5 again after accepting packets through 4.'],
    ['Restart at 5', 2.04,.95,0, 'The test flags a replay that starts too early, starts late or skips a packet.']);

  verify('UVM AXI Multi-ID Read Reorder Verification',
    ['Send A1, A2, B1', -1.94,.86,0, 'Two reads share the tag A. A third read carries the independent tag B.'],
    ['A2 arrives first', 0,1.96,0, 'Memory can finish A2 early, but the buffer must hold it for A1.'],
    ['A1 before A2', 1.94,.86,0, 'The test enforces order within A while allowing B to finish separately.']);

  verify('UVM CHI-Style Coherent Snoop-Filter Verification',
    ['Find the owners', -2.03,1.16,0, 'A directory records which caches hold a copy of this block.'],
    ['Request a write', 0,1.59,0, 'Only caches holding the block should receive a request to give it up.'],
    ['Check recipients', 2.03,1.16,0, 'A second directory catches any holder skipped or unrelated cache disturbed.']);

  verify('UVM Scatter-Gather DMA Descriptor Engine Verification',
    ['Scattered pieces', -1.99,1.6,0, 'A list specifies which pieces of memory to copy and how long each piece is.'],
    ['Follow the list', 0,1.69,0, 'The engine moves bytes from separate locations to their destinations.'],
    ['Compare bytes', 1.99,1.6,0, 'The test checks addresses and contents to catch missing or misplaced bytes.']);

  verify('UVM DDR Bank-Command Scheduler Verification',
    ['Request a row', -1.68,1.27,-1.28, 'One bank already has the requested row open. Another needs a new row.'],
    ['Open or reuse', 0,1.34,.16, 'An open row is ready to use. A different row needs a close and an open.'],
    ['Check commands', 1.68,.82,1.29, 'The test catches a read or write sent before the right row is ready.']);

  verify('UVM Two-Level Page-Table Walker Verification',
    ['Start at root', -1.78,1.19,0, 'A virtual address selects an entry in the first address table.'],
    ['Follow a pointer', 0,1.55,0, 'That entry can map a large page directly or point to a second table.'],
    ['Check the page', 1.78,1.39,0, 'The test catches a wrong physical page or a missing fault on an invalid entry.']);

  verify('UVM Gshare Branch-Predictor Verification',
    ['Record turns', -.13,1.16,-1.13, 'Save which way the last few branches went.'],
    ['Mix in location', -1.78,1.32,0, 'Combine that history with the current instruction address to select a counter.'],
    ['Check the guess', 1.68,1.31,.84, 'The test catches a wrong table lookup or an update to the wrong counter.']);

  verify('UVM Power-Domain Isolation and Retention Controller Verification',
    ['Save state', -1.89,1.2,-.82, 'Before switching a circuit off, save the values it will need on wake-up.'],
    ['Isolate power', 0,1.54,0, 'Isolate outputs before cutting power so neighbors never see invalid data.'],
    ['Verify wake-up', 1.89,1.2,.82, 'The test catches lost values or outputs released before power is stable.']);

  verify('UVM Credit-Based High-Speed Link Controller Verification',
    ['Spend a credit', -1.97,1.59,0, 'One credit means the receiver has space for one more unit of data.'],
    ['Stop at zero', 0,1.14,.76, 'With no space left, the sender must pause until a credit returns.'],
    ['Check the count', 1.97,1.59,0, 'The test catches an extra send or a credit counted twice.']);

  verify('UVM March C- SRAM BIST Controller Verification',
    ['Fill with zeros', -1.93,.86,.16, 'The built-in test writes a known pattern into every memory cell.'],
    ['Read, then flip', 0,2.16,.12, 'Sweep forward and backward, reading each value before writing its opposite.'],
    ['Check each read', 1.93,.86,.16, 'A wrong read can expose a stuck bit or a write that changed a nearby cell.']);

  arch('Bimodal 2-bit Branch Predictor',
    ['Remember a turn', -1.78,1.22,0, 'Each branch location selects a counter with four possible values.'],
    ['Adjust one step', -.16,.78,.59, 'A taken branch moves it up. A skipped branch moves it down, within 0 to 3.'],
    ['Predict the next', 1.68,1.19,.84, 'Values 2 and 3 predict taken. One surprise cannot reverse a strong prediction.']);

  arch('Radix-4 Booth Signed Multiplier',
    ['Multiply 6 × 5', -1.77,1.15,0, 'Represent the multiplier 5 as one group of four plus one.'],
    ['Shift and add', 0,1.64,0, 'Work two bits at a time. One group contributes 6 and the other contributes 24.'],
    ['Get 30', 1.77,1.15,0, 'The partial products sum to 30. Signed groups handle negative inputs too.']);

  arch('RV32I Decoder + Immediate Gen',
    ['Read ADDI', -1.22,1.04,-.17, 'One instruction contains an operation, register numbers and a constant.'],
    ['Extract −3', -1.22,.85,1.01, 'The decoder rebuilds the constant and extends its sign to 32 bits.'],
    ['Select addition', 1.22,1.08,-.17, 'Control wires tell the arithmetic unit to add −3 to the selected register.']);

  arch('RV32I Load/Store Unit + Memory',
    ['Pick a byte', -1.68,1.26,-1.28, 'The low address bits select a byte within a four-byte word.'],
    ['Write one lane', -.56,1.15,.16, 'Only the selected byte changes. The other three stay intact.'],
    ['Read it back', 1.68,.82,1.29, 'A signed read extends the sign bit. An unsigned read fills upper bits with 0.']);

  arch('RV32I Register File (2R / 1W)',
    ['Read 2 values', -2.06,1.08,-.43, 'Two ports let one instruction read two registers at once.'],
    ['Write 1 result', 0,1.29,0, 'A third port writes the result on a clock tick. Register zero stays zero.'],
    ['Pass it directly', 2.06,1.08,-.43, 'If a read needs that result immediately, a direct path supplies the new value.']);

  arch('Single-Cycle RV32I ALU',
    ['Choose 9 and 4', -1.77,1.16,0, 'Two registers supply the numbers to one arithmetic unit.'],
    ['Select ADD', 0,1.69,0, 'An instruction chooses addition instead of a shift, comparison or logic test.'],
    ['Return 13', 1.77,1.16,0, 'The result is 13 in the same cycle. The zero flag stays off.']);

  arch('Round-Robin Arbiter',
    ['A and B both ask', -2.04,1.04,0, 'Several devices need one shared resource. Only one can use it at a time.'],
    ['Give A a turn', 0,1.31,0, 'A rotating pointer selects the next waiting device. A goes first here.'],
    ['B goes next', 2.04,1.04,0, 'Priority advances after each grant, so A cannot keep cutting ahead of B.']);

  arch('Fully-Pipelined Newton-Raphson Fixed-Point Reciprocal Unit',
    ['Estimate 1 ÷ 4', -1.62,1.09,-.17, 'Start with a rough guess such as 0.2 for one quarter.'],
    ['Refine to 0.24', 0,1.14,-.17, 'Four times 0.2 falls short of 1 by 0.2. Add 0.2 times that gap to the guess.'],
    ['Reach 0.2496', 1.62,1.09,-.17, 'Repeating the correction gives 0.2496, much closer to 0.25.']);

  arch('N-Way Set-Associative Write-Back Cache with Tree-PLRU Replacement',
    ['Four candidates', -1.76,1.29,-.26, 'All four slots can hold the new block, but all four are full.'],
    ['Follow the tree', 0,2.33,-.25, 'Each fork points away from the side used most recently.'],
    ['Choose a slot', 1.76,1.29,-.26, 'The path picks a likely old block. Save it first if it has changed.']);

  arch('gshare Correlating Branch Predictor',
    ['Track the path', -.13,1.16,1.15, 'Two visits to the same branch can follow different paths.'],
    ['Mix the bits', -.16,1.72,0, 'An XOR combines recent branch results with the instruction address.'],
    ['Use the pattern', -1.78,1.22,0, 'Different histories can select different counters for that same branch.']);

  arch('Classic 5-Stage Pipelined RV32I Core',
    ['Fetch and decode', -1.95,1.06,-.17, 'Read an instruction and work out what it needs while the next one arrives.'],
    ['Execute', 0,1.14,-.17, 'The middle stage does the arithmetic or calculates a memory address.'],
    ['Finish and share', 1.95,1.06,-.17, 'Write the result back. The upper path feeds it to a waiting instruction early.']);

  arch('Branch Target Buffer (BTB) + Return Address Stack (RAS)',
    ['Spot a call', -1.78,1.22,0, 'A saved jump target lets the processor fetch the called function early.'],
    ['Save the return', 1.68,1.52,-.84, 'Each nested call pushes the address that should run when it returns.'],
    ['Jump back', 1.68,.96,.84, 'The latest saved address predicts where the next return will land.']);

  arch('Stride Prefetcher (Reference Prediction Table)',
    ['See 8, 12, 16', 1.78,1.16,0, 'One instruction reads a series of memory addresses.'],
    ['Learn +4', 0,1.48,-.99, 'Repeated gaps of four suggest that the next address will be 20.'],
    ['Fetch 20 early', -1.78,1.39,0, 'The prefetcher asks for the predicted data before the processor needs it.']);

  arch('Explicit Register Renaming Unit (RAT + Free List)',
    ['Reuse a name', -1.87,1.27,-1.28, 'Two instructions both write register 5, but they produce different values.'],
    ['Choose free space', -.37,1.57,0, 'The second write gets a new physical register from the free list.'],
    ['Keep both values', 1.87,.81,1.29, 'Older readers still see the first value. New readers find the second.']);

  arch('Out-of-Order Issue Queue (Reservation Stations)',
    ['A is waiting', -1.68,1.26,-1.28, 'Instruction A needs an input that has yet to arrive.'],
    ['B is ready', .56,1.05,.16, 'The scheduler can send independent instruction B to run before A.'],
    ['Wake A', 1.68,.82,1.29, 'A matching result wakes A. The oldest ready instruction gets first choice.']);

  arch('MESI Snooping Cache-Coherence Controller',
    ['Share a line', -1.89,1.2,-.82, 'Several cores can hold clean copies of the same memory block.'],
    ['Hear a write', 0,1.55,0, 'When one core asks to modify the block, all caches hear the request.'],
    ['Drop old copies', 1.89,1.2,.82, 'The writer gains exclusive control. Other cores discard their stale copies.']);

  arch('Non-Blocking (Lockup-Free) Cache MSHR File',
    ['Miss on A', -1.18,1.49,-.26, 'The cache needs block A from memory. It reserves a slot to track the wait.'],
    ['Keep working', -.27,.86,1.22, 'Another read can hit the cache while A is still on its way.'],
    ['Match the reply', 1.18,1.49,-.26, 'When A arrives, its tracking entry identifies which request to complete.']);

  arch('FR-FCFS DRAM Memory-Access Scheduler',
    ['Requests wait', -1.87,1.26,-1.28, 'Several requests compete to read different rows of memory.'],
    ['Reuse open rows', .37,1.16,.16, 'A ready request for an open row can pass an older one that needs a row switch.'],
    ['Limit overtakes', 1.87,.81,1.29, 'A limit on how often requests can pass keeps older work moving.']);

  arch('Out-of-Order Load/Store Queue',
    ['Read early', -1.97,.88,-.62, 'A read runs before an older write has finished computing its address.'],
    ['Compare later', 0,1.96,0, 'If both addresses match, the early read may have used stale data.'],
    ['Retry if needed', 1.97,.88,.62, 'The processor can undo that read and retry it with the correct value.']);

  arch('Parameterized SECDED ECC Pipeline',
    ['Protect 64 bits', -1.68,1.21,0, 'The encoder adds check bits before data enters storage.'],
    ['Compare checks', 0,1.34,0, 'On the way back, a mismatch pattern can identify a single flipped bit.'],
    ['Fix 1, flag 2', 1.68,1.21,0, 'Correct one error. Report two so the reader knows the word is unreliable.']);

  arch('Five-Port Wormhole Network-on-Chip Router',
    ['Packet arrives', -1.99,.96,0, 'A packet travels in small pieces between processors on the same chip.'],
    ['Choose the axis', 0,1.55,0, 'First move across the grid. Move vertically once the column matches.'],
    ['Pass it on', 1.99,.96,0, 'The next link accepts a piece when ready. Later pieces follow its path.']);

  arch('Dual-Issue Instruction Fetch Queue',
    ['Fetch a pair', -1.62,.93,-.62, 'Two instructions can enter together with their branch predictions.'],
    ['Hold the order', 0,1.77,0, 'A pause downstream keeps the pair in place while the queue has room.'],
    ['Send two on', 1.62,.93,.62, 'Two ready instructions leave together. A redirect clears the wrong path.']);

  arch('Programmable Hardware Performance Monitor',
    ['Pick events', -1.96,.98,.16, 'Select events to count while the processor runs, such as completed work.'],
    ['Count in parallel', 0,2.16,0, 'Separate counters track clock cycles, finished instructions and chosen events.'],
    ['Take a snapshot', 1.96,.98,.16, 'Capture all counts at once so they describe exactly the same time interval.']);

  arch('Store-Set Memory-Dependence Predictor',
    ['Spot a conflict', -1.78,1.23,0, 'A read happened too soon, before an earlier write to the same address.'],
    ['Remember the pair', -.16,1.42,0, 'The predictor links the two instructions in a shared set.'],
    ['Wait next time', 1.68,1.18,.84, 'Future loads in that set wait for the latest matching store to run.']);

  arch('Fully-Associative Victim Cache',
    ['Evict A for B', -1.18,1.49,-.26, 'Blocks A and B compete for a single slot in the main cache.'],
    ['Keep A nearby', 1.18,.99,-.26, 'A small side cache keeps A after B takes the main slot.'],
    ['Swap A back', 0,2.09,0, 'A new request for A swaps the blocks instead of reading A from memory again.']);

  arch('Directory-Based Snoop Filter',
    ['Who holds A?', -2.03,1.17,0, 'The directory tracks which caches have a copy of block A.'],
    ['Consult the list', 0,1.86,0, 'When a writer asks for A, the directory identifies the caches that matter.'],
    ['Ask only holders', 2.03,1.17,0, 'Only those caches need a message. Unrelated cores carry on working.']);

  arch('Dual-Clock Asynchronous FIFO',
    ['Write on clock A', -1.66,1.83,-.79, 'One clock controls when data enters the queue.'],
    ['Share positions', 0,.85,0, 'Each side shares its position using a code that changes one bit at a time.'],
    ['Read on clock B', 1.66,1.83,-.79, 'A second clock takes the oldest available item at its own pace.']);

  arch('Burst DMA Engine',
    ['Set up a copy', -1.97,1.3,0, 'The processor specifies a source, a destination and how much data to copy.'],
    ['Move a burst', 0,1.19,.28, 'The engine groups transfers and holds returned data when the writer is busy.'],
    ['Report done', 1.97,1.3,0, 'After the last write, the engine signals that the copy is complete.']);

  arch('Credit-Based Virtual-Channel Scheduler',
    ['Three queues', -1.94,.94,0, 'Three logical channels share one physical connection.'],
    ['Check for space', 0,1.96,0, 'A credit means the receiving channel has space for one more piece of data.'],
    ['Rotate turns', 1.94,.94,0, 'The scheduler takes turns among ready channels and skips those out of space.']);

  arch('Outstanding Coherence Transaction Tracker',
    ['Send two requests', -1.49,1.27,-1.28, 'Two memory operations ask other cores to confirm changes to shared data.'],
    ['Match each reply', 0,1.57,0, 'Replies can arrive in either order. A tag links each to the right request.'],
    ['Wait for all', 1.49,.82,1.29, 'An operation finishes only after all its expected confirmations arrive.']);

  arch('Directory-Based Coherence Home Agent',
    ['Ask to write', -1.89,1.22,-.82, 'One core wants to change a block that other cores may still hold.'],
    ['Contact holders', 0,2.03,0, 'The home agent checks the directory and asks those holders to drop copies.'],
    ['Grant ownership', 1.89,1.22,.82, 'After the replies, the writer can safely take ownership and change the block.']);

})();
