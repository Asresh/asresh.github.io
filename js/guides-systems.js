/* Project-specific callouts, anchored in the coordinate system of scenes-systems.js. */
(function () {
  'use strict';
  const guides = window.ProjectGuides;

  guides['aisystems:Flow Health Observatory'] = [
    ['Watch traffic', -2.11, .66, .84, 'Each line tracks one network connection.'],
    ['Spot retries', -.1, 2.04, 0, 'The red peak marks a burst of packets that had to be sent again.'],
    ['Trace the issue', 2.11, .66, 0, 'A report links the affected connection to the retries behind the diagnosis.']
  ];
  guides['aisystems:Collective Transport Lab'] = [
    ['Split the data', -2.05, 1.04, 0, 'Each computer splits its list of numbers into chunks.'],
    ['Add on the way', 1.03, 1.04, -1.15, 'As chunks travel around the ring, each computer adds its own values.'],
    ['Share the sums', 1.03, 1.04, 1.15, 'A second pass gives every computer a copy of every finished sum.']
  ];
  guides['aisystems:Inference Gateway'] = [
    ['Ask a model', -2.19, 1.23, 0, 'The gateway checks the deadline and how many requests the user can send.'],
    ['Server fails', 1.84, 1.45, -1.06, 'A failed request can take a different route while there is time left.'],
    ['Try a backup', 1.84, 1.45, 1.06, 'The gateway retries on another model server and returns its answer.']
  ];
  guides['aisystems:Company Analysis Agent'] = [
    ['Read sources', -1.94, .53, -1.12, 'Agents review prices, news, company finances and market sentiment.'],
    ['Compare trends', 0, 1.51, .25, 'They compare the figures with what people are saying about the company.'],
    ['Explain the case', 1.68, 2.13, .66, 'The report ties each claim about the company to its supporting evidence.']
  ];
  guides['aisystems:SignalDesk Incident Triage Copilot'] = [
    ['Find alerts', -1.39, .88, .62, 'Several services raise alerts at once.'],
    ['Rank urgency', 1.53, 1.09, .97, 'Service owners, recent changes and response guides help rank the alerts.'],
    ['Review the fix', 1.53, 1.97, -.4, 'The top alert comes with evidence and a proposed action for human review.']
  ];
  guides['aisystems:BoundaryCheck AI Readiness Scanner'] = [
    ['Scan locally', -1.7, 1.01, -.68, 'Before launch, a scanner checks the AI setup on the local machine.'],
    ['Flag a gap', -.34, .93, 0, 'A red tile marks a check that failed and links to the evidence.'],
    ['Show a fix', 1.7, 1.01, .68, 'The report gives the team a concrete step to address the gap.']
  ];

  guides['codesign:INT8 Systolic GEMM Accelerator'] = [
    ['Feed two grids', -2.31, .93, -.94, 'Two grids of small integers enter an array of 64 calculators.'],
    ['Multiply and add', -.23, 1.44, -.19, 'Each cell multiplies two values and keeps a running sum as they pass.'],
    ['Read the sums', 2.31, .93, .94, 'The software reads one result per cell to build the output grid.']
  ];
  guides['codesign:HFT Alpha-Signal Engine'] = [
    ['Track price', -2.05, 1.13, .33, 'Each trade updates the price history for one stock.'],
    ['Smooth the noise', 0, 1.65, -.52, 'A moving average gives recent prices more weight than older ones.'],
    ['Spot a jump', 2.05, 1.46, .33, 'The gap from the average is measured against typical price swings.']
  ];
  guides['codesign:CAM Limit Order-Book / BBO'] = [
    ['Buy at $99', -1.36, 1.71, -1.2, 'Blue bars show orders to buy. The highest bid is $99.'],
    ['Sell at $101', 1.36, 1.71, -1.2, 'Red bars show orders to sell. The lowest asking price is $101.'],
    ['$2 apart', 0, 1.17, .79, 'A price update refreshes the best quotes. Here the gap is $101 minus $99.']
  ];
  guides['codesign:CORDIC Special-Function Unit'] = [
    ['Aim for 30°', -1.13, 1.24, .24, 'Start with a horizontal pointer and a target angle of 30 degrees.'],
    ['Turn in steps', -.26, 1.74, .24, 'Small turns in both directions bring the pointer closer to the target.'],
    ['Sine is 0.5', .63, 1.74, 0, 'At 30 degrees the tip rises half a radius, so the sine is 0.5.']
  ];
  guides['codesign:Philox Counter-Based RNG'] = [
    ['Count up', -1.71, .42, -1.42, 'Each counter value gives the generator a different starting point.'],
    ['Mix the bits', -.57, 1.44, 0, 'Four lanes mix counters with a key to make repeatable random numbers.'],
    ['512 bits out', 1.71, .42, 1.42, 'Each lane delivers 128 bits. Together they deliver 512 per clock tick.']
  ];
  guides['codesign:Tiled Bitonic Sort'] = [
    ['4, 2, 3, 1', -2.12, 1.46, -1.13, 'Four example keys arrive out of order. Taller bars stand for larger keys.'],
    ['Swap pairs', 0, 1.08, 0, 'Pairs swap positions to put the smaller and larger keys on the right paths.'],
    ['1, 2, 3, 4', 2.12, 1.46, 1.13, 'The final row runs from shortest to tallest. The full circuit sorts 16 keys.']
  ];
  guides['codesign:Parallel Prefix-Sum (Scan)'] = [
    ['Start with 2', -2.12, .41, .65, 'Each lane starts with one number. Try 2, 3 and 4 in the first three lanes.'],
    ['2 + 3 = 5', -1.51, 1.03, .22, 'Neighboring lanes add at the same time. The second now holds 5.'],
    ['2 + 3 + 4 = 9', -.91, 2.27, -.65, 'Longer links carry sums farther. The first three totals are 2, 5 and 9.']
  ];
  guides['codesign:Bilinear Texture-Filter Engine'] = [
    ['Read 4 colors', -1.66, .7, -.7, 'A texture sample falls between four colored squares.'],
    ['Favor near colors', -.92, 1.95, 0, 'The closer the white point is to a corner, the more that color counts.'],
    ['Blend one pixel', 1.56, 1.14, 0, 'The cube shows the blend of the four colors at that point.']
  ];
  guides['codesign:Streaming FIR Accelerator'] = [
    ['Save samples', -1.96, 1.64, -.49, 'A stream of signal values enters a row of eight filter taps.'],
    ['Apply weights', .28, .81, .82, 'Each tap multiplies one sample by its own weight.'],
    ['Add the results', 1.96, .5, 1.32, 'Adding the weighted samples produces the next filtered value.']
  ];
  guides['codesign:GPU Bitpack Decode Engine'] = [
    ['Packed prices', -2.03, .83, 0, 'Storing small changes instead of full prices saves space.'],
    ['Unpack changes', 0, 1.02, 0, 'The decoder separates each change and restores its positive or negative sign.'],
    ['Restore prices', 1.93, 1.42, .94, 'Applying the changes to a starting price rebuilds the original values.']
  ];
  guides['codesign:GPU CRC Feed Integrity Engine'] = [
    ['Read 4 bytes', -2.09, 1.18, 0, 'Four bytes of a market update enter the checker together.'],
    ['Compute a check', -.18, 2.02, 0, 'The rings combine their bits into a running error check called a CRC.'],
    ['Compare codes', 1.91, 1.27, 0, 'A match passes the check. A mismatch flags possible damage in transit.']
  ];
  guides['codesign:GPU Pretrade Risk Engine'] = [
    ['New order', -2.24, .9, 0, 'A trader submits an order to buy or sell shares.'],
    ['Six risk checks', -.36, 1.92, 0, 'Each gate tests a rule. A single failed check can block the order.'],
    ['Pass or block', 2.23, .9, 0, 'Only an order that passes all six checks can continue.']
  ];
  guides['codesign:GPU Moe Router Engine'] = [
    ['One token', -1.76, 1.45, 0, 'The model receives a token, such as a word or part of a word.'],
    ['Rank experts', -.72, 1.45, 0, 'A router scores specialized parts of the model for this token.'],
    ['Send to top 2', 1.64, 1.58, 0, 'Only the two experts with the highest scores receive a copy of the token.']
  ];
  guides['codesign:GPU Allreduce Collective Engine'] = [
    ['Local values', -1.72, .79, -.92, 'Four processors each hold a list of numbers.'],
    ['Add by position', 0, 1.52, 0, 'For a sum, combine the first entries, then the second entries and so on.'],
    ['Send to all', 1.72, .79, .92, 'Every processor receives the same combined list.']
  ];
  guides['codesign:GPU Ann Search Engine'] = [
    ['Search query', 0, 1.3, 0, 'The gold point represents a search query as a list of numbers.'],
    ['Measure gaps', .76, 1.56, -.6, 'The lines connect the query to nearby points in a collection.'],
    ['Return matches', 1.66, .66, .91, 'The closest candidates become the search results.']
  ];
  guides['codesign:GPU Kv Cache Paging Engine'] = [
    ['Find past tokens', -1.61, 1.98, 0, 'A language model needs saved data from earlier tokens.'],
    ['Map each page', 0, 1.18, 0, 'A table maps pages in token order to their actual locations in memory.'],
    ['Reuse the data', 1.72, .38, 0, 'The model can reuse those values as it generates the next token.']
  ];
  guides['codesign:GPU Embedding Gather Engine'] = [
    ['Look up IDs', -1.74, 1.62, -.74, 'A recommender looks up a list of item IDs across several memory banks.'],
    ['Gather rows', .58, 1.62, -.74, 'Each selected row holds a list of numbers describing one item.'],
    ['Combine items', .32, .61, 1.07, 'The engine combines the rows into one list for the recommendation model.']
  ];
  guides['codesign:GPU Kernel Dag Scheduler'] = [
    ['Launch first', -2.06, 1.26, 0, 'The first task has no unfinished work ahead of it.'],
    ['Run in parallel', 0, 1.95, -1.21, 'Independent tasks can start together once their inputs are ready.'],
    ['Wait for inputs', 2.06, 1.26, 0, 'The final task waits for both incoming branches to finish.']
  ];
  guides['codesign:GPU P2P Transport Engine'] = [
    ['Queue a copy', -1.87, 1.43, -.38, 'One GPU queues a block of data for another GPU.'],
    ['Send directly', 0, 1.68, 0, 'The transfer moves data between the two devices over a direct link.'],
    ['Receive data', 1.87, 1.43, .38, 'The other GPU receives the block. Traffic can also travel back.']
  ];
  guides['codesign:GPU Spec Decode Verifier'] = [
    ['Draft words', -2.06, 1.26, 0, 'A draft model proposes several ways the text could continue.'],
    ['Check branches', 0, 1.95, -1.21, 'The verifier compares each proposed path with the main model.'],
    ['Keep a match', 2.06, .76, 1.21, 'An accepted path extends the text. Red branches are discarded.']
  ];
  guides['codesign:GPU Mx Cast Riscv Unit'] = [
    ['Read numbers', -1.69, 1.4, 0, 'The processor reads a group of numbers to convert.'],
    ['Share a scale', 0, 1.96, 0, 'A custom instruction uses a common scale for the group.'],
    ['Use fewer bits', 1.69, 1.4, 0, 'The shared scale lets the processor store each number in fewer bits.']
  ];
  guides['codesign:Hid Touch Fusion Engine'] = [
    ['Sense a press', -1.25, .85, 0, 'Each touch pad has four zones that respond to pressure.'],
    ['Remove bias', 1.25, .85, 0, 'The engine accounts for what each sensor reads when untouched.'],
    ['Combine readings', 0, 2.02, 0, 'Calibrated signals from both pads come together in one report.']
  ];
  guides['codesign:Ddr Ras Scrub Engine'] = [
    ['Read memory', -1.86, 1.22, -.69, 'A scanner checks stored data for bits that changed unexpectedly.'],
    ['Fix a single bit', -.62, 1.22, .69, 'If one bit changed, the engine corrects it and writes the data back.'],
    ['Report two bits', .744, 1.58, .69, 'Two changed bits trigger a warning. The original data stays untouched.']
  ];
  guides['codesign:Usb Audio Rate Matcher'] = [
    ['Audio arrives', -2.08, 1.11, -.79, 'Audio samples arrive over USB at a slightly different rate from playback.'],
    ['Measure drift', 0, 2.22, 0, 'A buffer filling or draining tells the engine which way to adjust.'],
    ['Match playback', 2.08, 1.11, .79, 'It estimates values between samples to match the playback clock.']
  ];
  guides['codesign:Motor Current Loop'] = [
    ['Read currents', -.78, .99, 1.11, 'The controller measures current in the motor windings.'],
    ['Apply a gain', 1.62, 1.27, -.62, 'It scales each phase reading to work out the next control value.'],
    ['Guard the limit', 1.62, .89, .62, 'A separate check catches excessive current before the next update.']
  ];
  guides['codesign:Sobel Line Buffer'] = [
    ['Save two rows', -2.05, .45, .54, 'Two stored rows and one incoming row supply a patch of nine pixels.'],
    ['Compare sides', -.73, 1.14, -.79, 'The moving square measures brightness changes across and down the patch.'],
    ['Show the edge', 1.74, 1.22, 0, 'A larger change produces a stronger edge in the output image.']
  ];
  guides['codesign:Sdr Preamble Correlator'] = [
    ['Radio samples', -2.03, 1.27, -.91, 'The moving wave shows a received radio signal.'],
    ['Match a pattern', 0, 1.27, .92, 'The receiver compares eight samples with a known opening pattern.'],
    ['Find the start', 1.79, .49, 0, 'A strong match helps the receiver locate the start of a message.']
  ];
  guides['codesign:Spdm Nonce Replay Guard'] = [
    ['Read a code', -2.09, .73, .24, 'Each request carries a value intended for one use only.'],
    ['Check history', 0, 1.8, 0, 'The guard compares it with 32 stored entries at once.'],
    ['Block repeats', -1.48, 1.48, -.24, 'A repeated code turns back in red. A fresh code can continue.']
  ];
  guides['codesign:Ras Fault Graph Engine'] = [
    ['Find a fault', -1.99, .94, -1.37, 'A fault begins at one component in a network of 16 components.'],
    ['Follow links', -.66, 1.52, -.46, 'Each link shows which other parts could be affected.'],
    ['Map the impact', 1.99, .94, 1.37, 'The search stops when following more links finds no new affected parts.']
  ];
  guides['codesign:Serdes Eye Margin Engine'] = [
    ['Overlay signals', -2.24, 1.23, .42, 'Repeated signals overlap to reveal an opening shaped like an eye.'],
    ['Test timing', 0, 2.13, .42, 'The probe checks the bit error rate at different sampling times.'],
    ['Pick a window', 1.01, 1.23, 0, 'The widest low-error interval gives the receiver room for timing drift.']
  ];
  guides['codesign:Robot Arm Kinematics'] = [
    ['Turn the base', -1.59, .76, 0, 'The base angle sets the direction the arm faces.'],
    ['Bend the elbow', -.81, 1.97, 0, 'The angles and lengths of the two links determine how far the arm reaches.'],
    ['Locate the tip', .97, 1.47, 0, 'The controller follows each link from the base to locate the gripper.']
  ];
  guides['codesign:Firmware Trace Compressor'] = [
    ['4 repeats', -1.88, 1.09, -.76, 'The first four gold blocks record the same event four times.'],
    ['Count the run', 0, 1.42, .76, 'One bank counts repeated events while the other loads the next group.'],
    ['1 short record', 1.1, 1.09, .76, 'A single record stores the event and how often it occurred.']
  ];
  guides['codesign:Power Telemetry Fusion'] = [
    ['Read sensors', -2.02, 1.07, -.84, 'Several sensors report power conditions at the same time.'],
    ['Find a dip', -.94, .88, .84, 'The hardware checks each sample for a sudden drop in voltage.'],
    ['Combine evidence', 1.51, 1.46, 0, 'The readings come together so firmware can assess the event.']
  ];
  guides['codesign:Ml Topk Command Engine'] = [
    ['Class scores', -1.93, 1.35, -.55, 'Each bar shows how strongly the model favors one possible answer.'],
    ['Rank by height', .48, 1.61, -.55, 'Hardware compares scores and tracks the largest ones.'],
    ['Keep the top 3', 0, .5, 1.04, 'Here the three leading classes move to the front in score order.']
  ];
  guides['codesign:Genomics Minimizer Stream Engine'] = [
    ['Read a window', -2.21, 1.22, 0, 'A sliding window groups nearby stretches of a sequence.'],
    ['Compare strands', 0, 1.22, 0, 'Each stretch gets the same code whichever strand it came from.'],
    ['Keep the minimum', 2.21, 1.22, 0, 'The smallest code gives the window a compact identifying marker.']
  ];
  guides['codesign:Vibration Goertzel Monitor'] = [
    ['Motor vibration', -1.44, 1.14, .79, 'A spinning machine produces vibrations at several frequencies.'],
    ['Watch 4 bands', .44, .88, 0, 'The monitor measures energy at four chosen frequencies.'],
    ['Spot a spike', 1.4, 1.7, 0, 'A rise in one band can reveal a change in the machine.']
  ];
  guides['codesign:Coherent Snoop Filter'] = [
    ['Check an address', -1.78, .98, -.91, 'One processor needs a memory address that others may have cached.'],
    ['Find copies', 0, 1.5, 0, 'A directory tracks which processors could hold a copy.'],
    ['Ask fewer chips', 1.78, .98, .91, 'Only processors that might have a copy need to check their caches.']
  ];
  guides['codesign:GPU Tile Mask Compactor'] = [
    ['Spot active work', -2.06, .64, -1.1, 'Colored tiles need work. The dark tiles have nothing to do.'],
    ['Skip empty tiles', 0, 1.67, 0, 'A mask tells the dispatcher which tiles to skip.'],
    ['Pack active jobs', 1.91, .64, 1.1, 'Useful work fills the output rows without leaving empty slots.']
  ];
  guides['codesign:Pcie Completion Reorder Engine'] = [
    ['Mixed replies', -1.98, .85, -.64, 'Replies from a device can arrive in a different order from the requests.'],
    ['Match by tag', 0, 1.52, 0, 'Each tag identifies the correct slot for a reply.'],
    ['Restore order', 1.98, .85, 1.28, 'The consumer gets the replies in the order it expects.']
  ];

  guides['ai:Quantized Matmul, End to End'] = [
    ['Use fewer bits', -2.14, 1.38, -.59, 'The model represents its numbers as small integers to save space.'],
    ['Multiply tiles', 0, 1.93, 0, 'Rows and columns meet in the array. Each pair of values is multiplied.'],
    ['Sum products', 1.22, .88, 1.18, 'The lower grid accumulates products to form the next layer of values.']
  ];
  guides['ai:2:4 Structured Sparsity'] = [
    ['Read 4 weights', -1.74, .46, -1.13, 'Each row starts with four weights. Two of them are zero.'],
    ['Skip 2 zeros', -.58, .46, .38, 'Position bits identify which two weights to keep in each group.'],
    ['Use 2 weights', .57, 1.84, 1.13, 'Only the two selected weights need to take part in multiplication.']
  ];
  guides['ai:LLM Top-K Sampler'] = [
    ['Score words', 2.08, .57, -.42, 'The model gives each possible next word or word fragment a score.'],
    ['Keep the top 3', -1.56, 1.91, -.42, 'The circuit keeps a sorted shortlist. Here the three tallest bars qualify.'],
    ['Pick one token', .69, .98, .86, 'The sampler can now pick the next token from that smaller set.']
  ];
  guides['ai:Kogge-Stone Scan'] = [
    ['One value each', -2.12, .41, 1.3, 'Each lane starts with one value from a model.'],
    ['Double the reach', -.3, 1.41, -.43, 'The links span one, then two, then four positions as totals grow.'],
    ['Running totals', 2.12, 1.91, -1.3, 'Each output holds the sum up to its position. The last holds the full sum.']
  ];
  guides['ai:Activation SFU (CORDIC)'] = [
    ['Input value', -2.29, .46, -.44, 'Moving from left to right shows how the output changes as the input rises.'],
    ['Rotate in steps', 1.62, 1.23, .23, 'Small rotations let the circuit approximate a curve using shifts and adds.'],
    ['Bound the result', .67, 2.11, -.44, 'The tanh curve flattens near −1 on the left and 1 on the right.']
  ];
  guides['ai:Sampling Entropy (Philox)'] = [
    ['Set a seed', -1.73, .53, 0, 'A seed and a counter identify the random values needed for a sample.'],
    ['Generate 4 lanes', -.58, 1.47, -.61, 'Four lanes create blocks of random bits at the same time.'],
    ['Draw a sample', 1.73, 1.47, .61, 'An AI model can use those bits to sample among possible next tokens.']
  ];
  guides['ai:The GPU/SIMT substrate'] = [
    ['Group requests', -1.86, 1.14, -.69, 'Nearby memory requests from GPU threads can travel together.'],
    ['Route to banks', 0, 1.53, .23, 'A switch routes each request to a memory bank and handles conflicts.'],
    ['Resume threads', 1.86, 1.33, .69, 'The scheduler can run groups of threads once their data is ready.']
  ];
})();
