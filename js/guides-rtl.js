/* Each label is attached to a point in the corresponding RTL scene.
   Numerical examples describe sample inputs, not measured performance. */
(function () {
  'use strict';
  const add = (title, ...steps) => { window.ProjectGuides['rtl:' + title] = steps; };

  // Market data, matching and transport.
  add('Redundant MoldUDP64 / ITCH Receiver',
    ['Twin feeds', -2.08, 1.42, -1, 'Two connections carry copies of the same numbered market updates.'],
    ['Drop repeats', .26, 1.7, 0, 'The receiver keeps the first copy and discards its twin.'],
    ['One stream', 2.04, 1.5, 0, 'Each update goes out once, in order.']);

  add('Banked Price-Time Matching Engine',
    ['Two equal bids', -1.55, 1.4, .35, 'Two buyers offer $10 for the same stock. The first bid arrived earlier.'],
    ['Seller asks $10', 1.67, 1.27, .35, 'A seller agrees to take $10 for one share.'],
    ['Oldest wins', 0, .92, .35, 'At the same price, the buyer who arrived first gets the share.']);

  add('Pre-Trade Risk and Execution Gateway',
    ['Order for $80', -2.04, 1.43, 0, 'An $80 order arrives with $100 of credit available.'],
    ['Reserve $80', 0, 1.73, .71, 'The gateway sets aside $80 so the next order can only use $20.'],
    ['Send order', 2.04, 1.43, 0, 'The order goes out. A full cancellation would release the $80.']);

  add('Ethernet / IPv4 / UDP Front End',
    ['Frame arrives', -1.81, 1.65, .25, 'A network cable delivers a frame containing a packet.'],
    ['Check headers', -.04, .97, -.37, 'The circuit checks the packet format, address and destination port.'],
    ['Route data', 1.91, 1.49, 1.06, 'The port selects which queue receives the contents of a valid packet.']);

  add('Market-by-Order State and Quote Engine',
    ['Buy orders', -1.62, 1.42, 0, 'Each turquoise bar tracks interest from buyers at one price.'],
    ['Sell orders', 1.62, 1.42, 0, 'New orders and cancellations change the red bars on the selling side.'],
    ['Set quotes', 0, .68, .9, 'With both sides up to date, the engine sets its own buy and sell prices.']);

  add('Multiclock Latency Telemetry',
    ['Start time', -1.54, 1.48, -.57, 'One clock marks when an event enters the system.'],
    ['Finish time', 1.54, 1.48, -.57, 'Another clock marks the exit. The circuit pairs the two timestamps.'],
    ['Count delays', 0, 1.06, .91, 'Each bar counts events in a delay range. Longer delays sit on the right.']);

  add('Nasdaq OUCH / SoupBinTCP Session',
    ['Submit order', -2, 1.96, .39, 'A client sends an order to the exchange.'],
    ['Wrap message', 0, 1.68, -.78, 'The session adds a length and type so the receiver can read one message.'],
    ['Track reply', 2, 1.96, .39, 'The exchange replies. A sequence number helps recover missed replies.']);

  add('Host/FPGA DMA Queues',
    ['Host memory', -1.31, 1.38, 0, 'Software queues a request to move a block of data from memory.'],
    ['Move data', 0, 1.93, -.5, 'A hardware engine transfers the block without the CPU copying each byte.'],
    ['Return slot', 1.86, .86, .73, 'A completion tells software that it can reuse this queue slot.']);

  // GPU execution, sorting and arithmetic.
  add('GPU Warp Scheduler + Register Scoreboard',
    ['Waiting group', -1.4, .86, 1.09, 'A group of GPU threads needs a value that is still being written.'],
    ['Find ready work', 1.98, .86, 0, 'The scheduler skips blocked groups and picks the oldest ready one.'],
    ['Issue work', 0, 2.04, 0, 'The selected group sends an instruction to the execution unit.']);

  add('SIMT Reconvergence (IPDOM) Stack',
    ['Split paths', -1.34, 2.03, 0, 'Some GPU threads take a branch. Others need the opposite path.'],
    ['Save state', 0, .93, .94, 'Each row stores which threads are active and where they will meet.'],
    ['Rejoin', 1.34, 2.03, 0, 'Once both paths finish, the original group continues together.']);

  add('Output-Stationary Systolic GEMM',
    ['Send a row', -2.19, .85, .49, 'One matrix sends the values 2 and 3 across a row.'],
    ['Send a column', .58, 1.39, -1.45, 'A second matrix sends 4 and 5 down a column.'],
    ['Keep 23', .58, 1.25, .49, 'At the crossing, the same cell adds 2 × 4 and 3 × 5 to get 23.']);

  add('SIMT Bank-Conflict Crossbar',
    ['Two requests', -1.99, .87, -.94, 'Two threads ask for different values from the same memory bank.'],
    ['Choose one', -.54, 1.68, .19, 'The switch sends one request first and keeps the other waiting.'],
    ['Take turns', 1.98, 1.31, -1.13, 'The bank handles the second request on the next available turn.']);

  add('Memory-Coalescing Unit',
    ['Eight reads', -1.99, .89, .56, 'Eight threads request small pieces of nearby data.'],
    ['Group addresses', .83, 1.35, -.75, 'Requests that fit in the same block of memory travel together.'],
    ['Two transfers', 1.98, 1.29, .75, 'Here all eight pieces fit in two blocks, so two reads are enough.']);

  add('2:4 Structured-Sparsity Engine',
    ['Four weights', -1.61, .63, 1.03, 'Take four weights. In this example they are 0, 3, 0 and 5.'],
    ['Skip zeros', .48, 1.78, 0, 'The selector uses stored positions to pick the matching input values.'],
    ['Two products', 1.74, 1.07, 1.03, 'Only 3 and 5 need to multiply their inputs. Zero terms add nothing.']);

  add('Hardware Priority Queue',
    ['New priority', 1.89, .57, 1, 'A new task arrives with priority 3. Smaller numbers go first.'],
    ['Insert in order', .52, 1.32, -.44, 'The circuit shifts larger values to make room between 2 and 4.'],
    ['Take minimum', -2.1, 1.27, -.44, 'The smallest value stays at the head, ready to leave next.']);

  add('Streaming Top-K Engine',
    ['New score', 1.95, .57, 1, 'Keep the three highest scores seen so far. A new 8 arrives.'],
    ['Compare', 0, 1.39, -.44, 'The leaders are 9, 7 and 5. The 8 pushes the 5 out.'],
    ['Keep 9, 8, 7', -1.35, 2.13, -.44, 'Three lit positions now hold 9, 8 and 7, in descending order.']);

  add('Segmented Prefix-Sum (Kogge-Stone)',
    ['Two groups', -2.19, .59, -.7, 'Start with 2 and 3 in one group, then 4 and 1 in another.'],
    ['Add neighbors', -.73, 1.13, .69, 'Each position adds earlier values until it reaches a group boundary.'],
    ['Get 2, 5, 4, 5', 2.19, 2.16, .7, 'The total restarts at 4, so the second group ends at 5.']);

  add('IEEE-754 binary32 FP Adder',
    ['1.5 plus 0.25', -1.86, 1.67, -.69, 'The two numbers use different powers of two.'],
    ['Align digits', -.41, .96, .69, 'Shift the smaller number so digits with the same value line up.'],
    ['Sum of 1.75', 1.89, 1.61, 0, 'The adder combines the aligned digits and rounds if needed.']);

  add('Radix-4 Booth Multiplier',
    ['Multiply 7 × 3', -1.18, 2.08, .31, 'The multiplier can express 3 as 4 minus 1.'],
    ['Shift and negate', 1.37, 1.31, 1.05, 'Shifting 7 left twice gives 28. Another row supplies negative 7.'],
    ['Combine to 21', -.8, .41, 1.05, 'Adding the rows gives 28 minus 7, or 21.']);

  add('Parallel CRC-32 (Ethernet FCS)',
    ['Read bytes', -2.09, 1, .52, 'A frame arrives as several bytes at a time.'],
    ['Mix bits', .21, .93, .52, 'The highlighted paths combine incoming bits with the previous check value.'],
    ['32 check bits', 0, 2.17, -.64, 'The final 32 bits help a receiver detect damage in transit.']);

  add('Bitonic Sorting Network',
    ['Unsorted input', -2.19, 1.11, -.35, 'Four values enter in the order 4, 1, 3, 2.'],
    ['Compare pairs', -.73, 1.4, .76, 'Each crossing compares a pair and sends its smaller value one way.'],
    ['1, 2, 3, 4', 2.19, 1.11, .35, 'After the fixed sequence of comparisons, the values leave in order.']);

  add('CORDIC Sine / Cosine',
    ['Pick an angle', -1.37, 1.32, .11, 'Start with an arrow and a target angle, such as 30 degrees.'],
    ['Small turns', -.64, 1.97, .09, 'Each step turns the arrow by a smaller amount using shifts and sums.'],
    ['Read the waves', 1.71, 1.16, .66, 'The tip gives cosine and sine. At 30 degrees the sine is one half.']);

  add('SECDED (72,64) Hamming ECC',
    ['64 data bits', -1.76, .73, -.52, 'A memory word starts with 64 data bits.'],
    ['8 check bits', 2, .77, .52, 'Eight extra bits let the reader test overlapping groups for errors.'],
    ['Fix one bit', -.5, 1.67, .52, 'One bad bit can be located and fixed. Two bad bits trigger a warning.']);

  // Handshakes, clock crossings and queues.
  add('AXI4-Lite Register Block',
    ['Choose address', -2, 1.47, -.62, 'Software selects a register by sending its address.'],
    ['Write one byte', 0, .94, -.52, 'A byte mask tells the hardware which part of the word to change.'],
    ['Confirm write', 2, 1.69, 1.31, 'The register keeps the other bytes and returns a status to the sender.']);

  add('I²C Master Controller',
    ['Select device', -2, 1.45, -.46, 'The controller puts a seven-bit device address on a shared wire.'],
    ['Clock each bit', .81, 1.93, 0, 'A second wire sets the pace. A slow device can hold the clock low.'],
    ['Acknowledge', 2, 1.45, .46, 'The selected device pulls the data wire low to confirm a byte.']);

  add('Async (Dual-Clock) FIFO',
    ['Write clock', -1.39, 1.37, -.68, 'The producer adds items at its own clock speed.'],
    ['Wait in order', 0, 1.16, .84, 'The queue holds items while each side safely shares its position.'],
    ['Read clock', 1.39, 1.37, -.68, 'The consumer takes the oldest available item at a different speed.']);

  add('SPI Master (all 4 modes)',
    ['Choose mode', -2, 1.45, -.41, 'A mode sets the resting clock level and when to read each bit.'],
    ['Pulse clock', 0, 1.68, .99, 'Clock edges tell both devices when to shift or sample a bit.'],
    ['Swap bits', 2, 1.45, .41, 'Separate data wires let both devices send and receive at once.']);

  add('UART (TX + RX)',
    ['Start bit', -2.03, 1.38, 0, 'A falling signal tells the receiver that a byte is starting.'],
    ['Eight data bits', 0, 1.27, -.31, 'The receiver samples near the middle of each bit using a shared rate.'],
    ['Stop bit', 2.03, 1.38, 0, 'A high stop bit marks the end of the byte.']);

  add('Sequential Integer Divider',
    ['Divide 17 by 5', -1.46, 1.47, .57, 'The circuit starts with 17 and looks for complete groups of 5.'],
    ['Three groups', 1.49, 1.34, .78, 'Shift and subtract steps build the quotient, one bit at a time.'],
    ['Two left', 1.49, 1.34, -.78, 'Three groups use 15. The remainder is 2.']);

  add('Round-Robin Arbiter',
    ['Requests wait', -2.11, 1.31, .11, 'Several devices want to use the same resource.'],
    ['Grant one turn', 0, 1.74, 0, 'A rotating pointer gives one waiting device permission to proceed.'],
    ['Next in line', 2.11, 1.31, .11, 'The search resumes after the winner and wraps around to the start.']);

  add('Synchronous FIFO',
    ['Write A then B', -1.99, .83, 0, 'Two items enter in order on successive clock ticks.'],
    ['Track space', 0, .96, 1, 'A count rises on writes and falls on reads to flag full or empty.'],
    ['Read A first', 1.99, .83, 0, 'The oldest item leaves first, so the reader sees A before B.']);

  add('Pipelined Ternary CAM (TCAM) Lookup Engine',
    ['Search key', -2.33, 1.69, 0, 'A destination address enters a table of routing rules.'],
    ['Try all rows', 0, .86, -.55, 'Each row checks its required bits and ignores the wildcard positions.'],
    ['Longest match', 1.88, .86, .55, 'If two prefixes match, the longer one selects the more specific route.']);

  // Trading subsystems.
  add('Cut-Through Streaming Market-Data Feed Parser',
    ['Incoming bytes', -1.68, 1.19, -.68, 'The beginning of a message arrives before its last bytes are available.'],
    ['Read type', 0, 2.09, 0, 'A type field tells the parser where to find each value.'],
    ['Split fields', 1.68, 1.12, .68, 'Price, quantity and other fields move to separate outputs as they arrive.']);

  add('Pre-Trade Risk Check Gate (Market-Access Firewall)',
    ['Order arrives', -1.74, .83, .39, 'A proposed order asks to buy 120 shares.'],
    ['Test five limits', 0, 1.45, 0, 'All five limits are checked together. Imagine the size limit is 100.'],
    ['Block order', 1.74, .87, 0, 'The order exceeds the size limit, so the gate stops it before the market.']);

  add('Direct-Mapped L2 Limit Order Book + BBO Engine',
    ['Best bid', -.99, 1.21, .47, 'Of buyers offering $9 or $10, the best bid is $10.'],
    ['Best offer', .99, 1.21, .47, 'Of sellers asking $11 or $12, the best offer is $11.'],
    ['Quote $10 / $11', 0, 1.7, -.43, 'A change at any price level can update these two best prices.']);

  add('Redundant A/B Market-Data Feed Arbiter',
    ['A sends 42', -1.68, 1.04, -.68, 'The first feed sends update 42 before update 41 arrives.'],
    ['B supplies 41', -.23, 1.67, .68, 'The other feed fills the gap with 41 and repeats 42.'],
    ['41 then 42', 1.68, 1.08, 0, 'The arbiter puts the updates back in order and drops the repeated 42.']);

  add('Cut-Through Order-Entry Egress Serializer',
    ['Order fields', -1.68, 1.07, .84, 'The circuit receives order details such as side, price and size together.'],
    ['Line up bytes', 0, 1.93, 0, 'The serializer puts each field in its required position on the wire.'],
    ['One message', 1.68, 1.07, 0, 'Bytes leave in sequence. A small buffer holds the next byte if output stalls.']);

  add('Hardware Nanosecond-Timestamp & Tick-to-Trade Latency Monitor',
    ['Tag a tick', -1.87, 1.31, -.73, 'A market update gets an identifier and an arrival time.'],
    ['Time the order', 0, 1.78, -.65, 'The matching outgoing order gets a timestamp from the same clock.'],
    ['Measure gap', 1.02, .87, .93, 'Subtracting the times gives the delay in nanoseconds for this trade path.']);

  add('Tick-to-Trade Marketable-Order Trigger Engine',
    ['Watch prices', -1.47, .97, .91, 'A saved rule says to buy when the best price reaches $10 or less.'],
    ['Meet target', .35, 1.52, .91, 'A new offer at $10 meets the rule and triggers a possible order.'],
    ['Check rate', 1.41, 1.17, -.64, 'The engine sends the order only if the rate limit permits it.']);

  // Coding, encryption and signal transforms.
  add('Reed–Solomon RS(n,k) Systematic Encoder over GF(2^M)',
    ['Input symbols', -1.98, .91, .52, 'A message arrives in small groups of bits called symbols.'],
    ['Build checks', 0, 1.94, -.56, 'Each new symbol updates a running set of check values.'],
    ['Append parity', 1.98, 1.09, .52, 'The original message and extra symbols help a receiver repair burst damage.']);

  add('AES-128 Block-Cipher Encryption Core (FIPS-197)',
    ['Secret key', -2.14, 1.92, .65, 'The sender supplies a secret key that is 16 bytes long.'],
    ['Mix 16 bytes', 0, 1.13, 0, 'Each round replaces and rearranges bytes, then mixes in a round key.'],
    ['Encrypted block', 2.14, 1.92, .65, 'The final 16 bytes are encrypted. The same secret key allows decryption.']);

  add('SHA-256 Cryptographic Hash Core (FIPS 180-4)',
    ['Message block', -2.1, 1.15, 0, 'A block of message bits enters the rotating word store.'],
    ['64 rounds', 0, 1.95, 0, 'A series of shifts, sums and bit operations updates eight working values.'],
    ['256-bit digest', 2.1, 1.15, 0, 'After the last block, eight 32-bit words form the message fingerprint.']);

  add('8b/10b Line Encoder (Widmer/Franaszek)',
    ['Eight bits in', -1.68, 1.1, .5, 'One byte may contain a long run of identical bits.'],
    ['Balance the line', 0, 1.98, 0, 'The encoder tracks the balance of ones and zeros when choosing a pattern.'],
    ['Ten bits out', 1.68, 1.1, -.41, 'The longer pattern has enough signal changes to keep the receiver in time.']);

  add('Hard-Decision Viterbi Decoder (rate-1/2, K=3)',
    ['Noisy bits', -2.19, .66, .35, 'Noise may have flipped a bit in a transmitted message.'],
    ['Score paths', -.73, 1.15, -.35, 'The decoder counts disagreements along each possible path.'],
    ['Best path', 2.19, 2.16, .35, 'The surviving path with the fewest disagreements gives the likely input.']);

  add('Pipelined Radix-2 DIT FFT (N=16, Q1.15)',
    ['16 samples', -2.19, 1.08, -.35, 'Sixteen measurements describe how a signal changes over time.'],
    ['Mix pairs', 0, 1.22, .35, 'At each crossing the circuit combines pairs using sums and differences.'],
    ['Find tones', 2.19, 1.18, -.35, 'The outputs show which frequencies are present in the samples.']);

  // Processors, memory and interconnect.
  add('5-Stage Pipelined RISC-V RV32I Integer Core',
    ['Fetch and read', -1.88, 1.22, 0, 'The first stages fetch an instruction and read its inputs.'],
    ['Execute', 0, 1.35, 0, 'The middle stage does the math while another instruction starts behind it.'],
    ['Write back', 1.88, 1.21, 0, 'The result reaches a register or takes a shortcut to a waiting instruction.']);

  add('4-Way Set-Associative Write-Back L1 Data Cache',
    ['Pick a set', -1.82, 1.81, .15, 'Part of the address selects a set with four possible storage slots.'],
    ['Try four slots', .61, 1.46, .86, 'The cache checks which slot, if any, holds the requested data.'],
    ['Make room', 1.82, .64, 1.51, 'A full set saves changes and replaces the least recently used block.']);

  add('RISC-V Sv32 MMU (TLB + hardware page-table walker)',
    ['Try shortcut', -2.03, 1.94, .74, 'The processor looks for a saved translation of a virtual address.'],
    ['Walk tables', -.48, .91, .54, 'On a miss, a table entry can point to a second table in memory.'],
    ['Find real page', 1.43, 1.93, -.54, 'The final entry gives the physical page and the permitted kinds of access.']);

  add('Out-of-Order Execution Engine (Tomasulo + Reorder Buffer)',
    ['First job waits', -2.02, 1.05, .97, 'An older instruction needs a value that has not arrived yet.'],
    ['Run ready job', 0, 1.72, 0, 'A later, independent instruction can run while the first one waits.'],
    ['Finish in order', 2.02, .78, -.97, 'A buffer makes results permanent in the original instruction order.']);

  add('SIMT Register-File Operand Collector',
    ['Read inputs', -1.99, 1.33, -.94, 'Several GPU instructions request register values at the same time.'],
    ['Share banks', 0, 1.58, .98, 'The collector schedules reads so requests for one bank take turns.'],
    ['Gather operands', 1.98, 1.27, 0, 'A complete set of inputs travels together to the unit that needs it.']);

  add('Wormhole Virtual-Channel NoC Router (5-port mesh node)',
    ['Packet arrives', -1.96, 1, 0, 'The front of a packet enters a router on the chip.'],
    ['Choose route', 0, 2.29, 0, 'The router moves across columns first, then rows, to reach the destination.'],
    ['Forward pieces', 0, 1, 1.24, 'The remaining pieces follow when the next router has space.']);

  add('FR-FCFS DRAM Memory Controller (JEDEC-style bank scheduler)',
    ['Requests queue', -2.02, 1.13, 1.15, 'Several requests target different rows of memory.'],
    ['Use an open row', -.4, 1.8, -.33, 'A request for a row already open can run before one that needs a new row.'],
    ['Observe timing', 2.02, 1.27, .61, 'The controller waits until the memory bank can safely accept each command.']);

  add('MESI Snooping Cache-Coherence Complex (4-core, cache-to-cache)',
    ['Read a value', -1.72, 1.11, 1.01, 'One processor asks for a value that another processor just changed.'],
    ['Broadcast', 0, 1.79, 0, 'All four caches check whether they hold a copy of that memory block.'],
    ['Share latest', 1.72, 1.11, -1.01, 'The cache with the newest copy supplies it directly to the reader.']);

  add('Descriptor-Driven 2D Strided DMA Engine',
    ['Select rows', -1.43, .92, -.69, 'Pick a rectangular patch of data, such as part of an image.'],
    ['Skip the gaps', -.61, 1.95, 1, 'After each row, a fixed step skips bytes outside the patch.'],
    ['Place rows', 1.43, .92, .69, 'The destination can space those same rows differently.']);

  add('Out-of-Order Load/Store Queue with Store-to-Load Forwarding',
    ['Save 7', -1.55, .98, -.87, 'A pending write will put the number 7 at a memory address.'],
    ['Match address', 0, 1.89, 0, 'A later read asks for exactly that address before memory has changed.'],
    ['Read 7 early', 1.55, .98, .87, 'The queue forwards 7 directly so the read need not wait for the write.']);

  add('PCIe-Style Link Training and Status State Machine',
    ['Find lanes', -2, 1.46, 0, 'Two devices exchange test patterns to find working signal lanes.'],
    ['Agree on width', 0, 1.29, -.33, 'The devices agree on how many lanes they can use together.'],
    ['Start traffic', 2, 1.46, .33, 'A stable link carries data. A failed check sends it back for another try.']);

  add('Directory-Based Cache-Coherent Home Node',
    ['Request block', -1.96, 1.13, 0, 'A processor asks for a memory block that may be cached elsewhere.'],
    ['Look up owner', 0, 2.16, 0, 'A directory records which processors might have a copy.'],
    ['Ask the owner', 1.96, 1.13, 0, 'The system contacts the relevant cache to retrieve the latest value.']);

  add('PCIe-Style Data Link Replay Engine',
    ['Send packet', -2, 1.19, 0, 'The sender keeps a copy of each packet until it gets a confirmation.'],
    ['Keep a copy', 0, 1.9, 1.14, 'The ring holds packets that may need to be sent again.'],
    ['Replay on error', 2, 1.19, 0, 'A reported error or a missed deadline triggers another transmission.']);

  add('PCIe-Style Completion Reorder Buffer',
    ['Issue A then B', -2.02, 1.03, .97, 'Two reads leave in order. The reply to B arrives first.'],
    ['Assemble pieces', 0, 1.53, 0, 'A tag on each piece tells the buffer which read it belongs to.'],
    ['Deliver A then B', 2.02, 1.74, 0, 'The buffer holds B until A is complete and can leave first.']);

  add('AXI4 ID-Aware Read Response Reorder Buffer',
    ['Two streams', -2.02, 1.67, .73, 'Reads carrying different IDs can finish in different orders.'],
    ['Group by ID', 0, 2.14, 0, 'Each returning piece joins the matching stream and waits for its turn.'],
    ['Order within ID', 2.02, 1.67, -.73, 'Each stream keeps its own order while the two streams share the output.']);

  // Filtering, diagnostics and control.
  add('Fixed-Point LMS Adaptive FIR Equalizer',
    ['Distorted input', -1.98, 1.15, -.91, 'A signal arrives with echoes from earlier samples.'],
    ['Adjust weights', 0, 1.18, .71, 'The filter compares its output with a known training value.'],
    ['Reduce error', 2.07, 1.12, .71, 'Each adjustment aims to cancel more of the echo in the next output.']);

  add('March C− SRAM Memory Built-In Self-Test Controller',
    ['Fill with zeros', -1.97, .75, .55, 'The test writes zeros across the memory array.'],
    ['Read and flip', 0, 1.77, 0, 'It checks each bit before flipping it, walking forward and backward.'],
    ['Flag a fault', 1.97, .76, -.55, 'The first unexpected value is saved with its address for diagnosis.']);

  add('Input-Queued Packet Switch with iSLIP Scheduling',
    ['Ask for output', -1.99, 1.03, .38, 'Two input queues want to send a packet to the same output.'],
    ['Pick a winner', 0, 1.18, 0, 'Each output offers a turn and each input accepts at most one offer.'],
    ['Send packet', 1.98, 1.33, -.38, 'Matched packets cross together. Rotating priority gives others a turn.']);

  add('Programmable Quadrature DDC with CIC Decimation',
    ['Tune a channel', -2.03, 1.17, -.77, 'A digital oscillator shifts the selected radio channel toward zero frequency.'],
    ['Keep two waves', 0, 1.44, 0, 'Two signals a quarter cycle apart preserve both amplitude and phase.'],
    ['Fewer samples', 2.03, 1.17, .77, 'A filter removes unwanted frequencies before reducing the sample rate.']);

  add('Multi-Domain Power and Reset Sequencer',
    ['Power on', -1.77, 1.25, -.37, 'A chip starts its first power supply while logic stays in reset.'],
    ['Wait for stable', -.59, .75, .78, 'A monitor confirms the voltage is ready before dependent circuits start.'],
    ['Release reset', 1.77, 1.22, -.37, 'Once the required supplies are ready, the next circuit can run.']);

  add('Per-Lane DDR Read-Eye Training Controller',
    ['Sweep timing', -1.89, 1.15, .65, 'The reader tries different delays when sampling each memory signal.'],
    ['Find clear span', 0, 1.89, -.65, 'A wide opening between the curves marks a range of reliable read times.'],
    ['Center the read', 0, 1.17, .65, 'The reader chooses the middle of that range to leave room for drift.']);

  add('SoC Clock Health and Failover Manager',
    ['Watch heartbeat', -1.36, 1.29, -.43, 'The monitor expects regular ticks from the active clock.'],
    ['Detect a stall', 0, .99, 1.11, 'If the ticks stop, the controller records the fault and requests a switch.'],
    ['Use backup', 1.36, 1.29, -.43, 'A healthy backup takes over after the switch is confirmed.']);

  add('Non-Blocking Cache MSHR Bank',
    ['First miss', -1.82, 1.14, .63, 'A read misses the cache, so the controller requests a block from memory.'],
    ['Join the wait', 1.82, 1.14, .63, 'A second read needs the same block and joins the existing request.'],
    ['One reply', 0, 2.24, -.63, 'A single returning block supplies both readers.']);

  add('Multi-Lane SerDes PCS Deskew and Elastic Buffer',
    ['Uneven arrival', -1.75, .86, -.89, 'Signals sent together on different wires arrive at slightly different times.'],
    ['Hold early data', 0, 1.19, .89, 'Each lane stores early pieces until the matching markers line up.'],
    ['Release together', 1.92, .84, 0, 'The aligned pieces leave together as one complete group.']);

  add('Multi-Context RISC-V PLIC Interrupt Controller',
    ['Devices call', -1.99, .93, -.75, 'Several devices signal that they need attention from a processor.'],
    ['Rank requests', 0, 1.49, 0, 'Each processor sets a minimum priority and chooses which signals to hear.'],
    ['Claim one', 2, 1.7, .75, 'A processor takes the highest eligible request and reports when it is done.']);

  add('PCIe Transaction Layer Credit Manager and VC Scheduler',
    ['Count credits', -1.91, 1.08, .03, 'Each stack represents space the receiver has promised for incoming data.'],
    ['Choose traffic', .32, 1.67, 0, 'The scheduler picks a waiting packet only if there is room for it.'],
    ['Spend credits', 2.11, 1.52, 0, 'Sending uses credits. The receiver returns them as its buffers empty.']);
})();
