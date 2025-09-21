const express = require('express');
const { PrismaClient } = require('./generated/prisma');
const cors = require('cors'); // Import cors

const app = express();
const prisma = new PrismaClient();
const port = 3000;

app.use(express.json());
app.use(cors()); // Use cors middleware

app.get('/', (req, res) => {
  res.send('Hello from Backend!');
});

// Endpoint to get all tournaments
app.get('/tournaments', async (req, res) => {
  try {
    const tournaments = await prisma.tournament.findMany();
    res.json(tournaments);
  } catch (error) {
    console.error('Error fetching tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// New endpoint to create a tournament
app.post('/tournaments', async (req, res) => {
  const { name, startDate, endDate, dailyStartTime, dailyEndTime, slotSizeMinutes, gameRules, tieBreakCriteria, numCourts, courtNames, categories } = req.body;

  try {
    const newTournament = await prisma.tournament.create({
      data: {
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        dailyStartTime,
        dailyEndTime,
        slotSizeMinutes: parseInt(slotSizeMinutes),
        gameRules,
        tieBreakCriteria,
        courts: {
          create: courtNames.map((name, index) => ({
            name,
            // For now, color is optional and not passed from frontend, can be added later
            // color: courtColors[index] || null,
          })),
        },
        categories: {
          create: categories.map((cat) => ({
            name: cat.name,
            numPairs: cat.numPairs,
          })),
        },
      },
      include: { // Include related data in the response
        courts: true,
        categories: true,
      },
    });
    res.status(201).json(newTournament);
  } catch (error) {
    console.error('Error creating tournament:', error);
    res.status(500).json({ error: 'Failed to create tournament', details: error.message });
  }
});

// Endpoint to get a single tournament by ID
app.get('/tournaments/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        courts: true, // Include related courts
        categories: true, // Include related categories
        players: true, // Include associated players
      },
    });
    if (tournament) {
      res.json(tournament);
    } else {
      res.status(404).json({ error: 'Tournament not found' });
    }
  } catch (error) {
    console.error(`Error fetching tournament ${id}:`, error);
    res.status(500).json({ error: 'Failed to fetch tournament' });
  }
});

// GET all categories for a specific tournament
app.get('/tournaments/:id/categories', async (req, res) => {
  const { id: tournamentId } = req.params;
  try {
    const categories = await prisma.category.findMany({
      where: { tournamentId },
      include: {
        pairs: true, // Optionally include pairs if needed later
        groups: true, // Optionally include groups if needed later
      },
    });
    res.json(categories);
  } catch (error) {
    console.error(`Error fetching categories for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// --- Player Management Endpoints ---

// GET all players
app.get('/players', async (req, res) => {
  try {
    const players = await prisma.player.findMany();
    res.json(players);
  } catch (error) {
    console.error('Error fetching players:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// POST a new player
app.post('/players', async (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Player name is required' });
  }
  try {
    const newPlayer = await prisma.player.create({
      data: { name },
    });
    res.status(201).json(newPlayer);
  } catch (error) {
    if (error.code === 'P2002') { // Unique constraint violation
      return res.status(409).json({ error: `Player with name '${name}' already exists.` });
    }
    console.error('Error creating player:', error);
    res.status(500).json({ error: 'Failed to create player' });
  }
});

// GET players for a specific tournament
app.get('/tournaments/:id/players', async (req, res) => {
  const { id } = req.params;
  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: { players: true },
    });
    if (tournament) {
      res.json(tournament.players);
    } else {
      res.status(404).json({ error: 'Tournament not found' });
    }
  } catch (error) {
    console.error(`Error fetching players for tournament ${id}:`, error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// POST to associate a player with a tournament
app.post('/tournaments/:id/players', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { playerId } = req.body;

  if (!playerId) {
    return res.status(400).json({ error: 'playerId is required' });
  }

  try {
    const updatedTournament = await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        players: {
          connect: { id: playerId },
        },
      },
      include: { players: true }
    });
    res.status(200).json(updatedTournament.players);
  } catch (error) {
    console.error(`Error associating player ${playerId} with tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to associate player with tournament' });
  }
});

// DELETE to disassociate a player from a tournament
app.delete('/tournaments/:id/players/:playerId', async (req, res) => {
    const { id: tournamentId, playerId } = req.params;
    try {
        await prisma.tournament.update({
            where: { id: tournamentId },
            data: {
                players: {
                    disconnect: { id: playerId },
                },
            },
        });
        res.status(204).send(); // No content
    } catch (error) {
        console.error(`Error disassociating player ${playerId} from tournament ${tournamentId}:`, error);
        res.status(500).json({ error: 'Failed to disassociate player' });
    }
});


// DELETE a player globally
app.delete('/players/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Check if the player is part of any pair
    const pairs = await prisma.pair.findMany({
      where: { OR: [{ player1Id: id }, { player2Id: id }] },
    });

    if (pairs.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete player because they are part of one or more pairs. Please remove them from all pairs first.',
      });
    }

    await prisma.player.delete({
      where: { id },
    });
    res.status(204).send(); // No content
  } catch (error) {
    console.error(`Error deleting player ${id}:`, error);
    res.status(500).json({ error: 'Failed to delete player' });
  }
});

// --- Pair Management Endpoints ---

// GET all pairs for a specific tournament
app.get('/tournaments/:id/pairs', async (req, res) => {
  const { id: tournamentId } = req.params;
  try {
    const pairs = await prisma.pair.findMany({
      where: { tournamentId },
      include: {
        player1: true,
        player2: true,
        category: true,
      },
    });
    res.json(pairs);
  } catch (error) {
    console.error(`Error fetching pairs for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch pairs' });
  }
});

// POST a new pair in a tournament
app.post('/tournaments/:id/pairs', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { player1Id, player2Id, categoryId } = req.body;

  if (!player1Id || !player2Id || !categoryId) {
    return res.status(400).json({ error: 'player1Id, player2Id, and categoryId are required' });
  }

  if (player1Id === player2Id) {
    return res.status(400).json({ error: 'A player cannot be paired with themselves' });
  }

  try {
    // Check if players are already in a pair in the same category
    const existingPairWithPlayer = await prisma.pair.findFirst({
      where: {
        categoryId,
        OR: [
          { player1Id: { in: [player1Id, player2Id] } },
          { player2Id: { in: [player1Id, player2Id] } },
        ],
      },
      include: {
        player1: true,
        player2: true,
      }
    });

    if (existingPairWithPlayer) {
        let existingPlayerName = '';
        if (existingPairWithPlayer.player1Id === player1Id || existingPairWithPlayer.player1Id === player2Id) {
            existingPlayerName = existingPairWithPlayer.player1.name;
        } else {
            existingPlayerName = existingPairWithPlayer.player2.name;
        }
      return res.status(409).json({ error: `El jugador ${existingPlayerName} ya está en otra pareja en esta categoría.` });
    }

    // Check if the exact pair already exists
    const existingPair = await prisma.pair.findFirst({
      where: {
        categoryId,
        OR: [
          { AND: [{ player1Id }, { player2Id }] },
          { AND: [{ player1Id: player2Id }, { player2Id: player1Id }] },
        ],
      },
    });

    if (existingPair) {
      return res.status(409).json({ error: 'Esta pareja ya existe en esta categoría.' });
    }

    const newPair = await prisma.pair.create({
      data: {
        tournamentId,
        player1Id,
        player2Id,
        categoryId,
      },
      include: {
        player1: true,
        player2: true,
        category: true,
      },
    });
    res.status(201).json(newPair);
  } catch (error) {
    console.error('Error creating pair:', error);
    res.status(500).json({ error: 'Failed to create pair' });
  }
});

// DELETE a pair
app.delete('/pairs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.pair.delete({
      where: { id },
    });
    res.status(204).send(); // No content
  } catch (error) {
    console.error(`Error deleting pair ${id}:`, error);
    res.status(500).json({ error: 'Failed to delete pair' });
  }
});

// --- Group Management Endpoints ---

// GET all groups for a specific category
app.get('/categories/:id/groups', async (req, res) => {
  const { id: categoryId } = req.params;
  try {
    const groups = await prisma.group.findMany({
      where: { categoryId },
      include: {
        pairs: { include: { player1: true, player2: true } },
        standings: { include: { pair: { include: { player1: true, player2: true } } } },
      },
    });
    res.json(groups);
  } catch (error) {
    console.error(`Error fetching groups for category ${categoryId}:`, error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// POST to generate groups for a category
app.post('/categories/:id/groups', async (req, res) => {
  const { id: categoryId } = req.params;
  const { numGroups } = req.body;

  if (!numGroups || numGroups <= 0) {
    return res.status(400).json({ error: 'numGroups must be a positive number' });
  }

  try {
    // Start a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete existing groups and standings for this category
      const existingGroups = await tx.group.findMany({ where: { categoryId } });
      if (existingGroups.length > 0) {
        const groupIds = existingGroups.map(g => g.id);
        await tx.groupStanding.deleteMany({ where: { groupId: { in: groupIds } } });
        await tx.group.deleteMany({ where: { id: { in: groupIds } } });
      }

      // 2. Fetch all pairs for the category
      const pairs = await tx.pair.findMany({ where: { categoryId } });
      if (pairs.length === 0) {
        throw new Error('No pairs found for this category to create groups.');
      }

      // 3. Shuffle pairs for randomness
      const shuffledPairs = pairs.sort(() => 0.5 - Math.random());

      // 4. Create new groups
      const groupNames = Array.from({ length: numGroups }, (_, i) => `Grupo ${String.fromCharCode(65 + i)}`);
      const createdGroups = [];
      for (const name of groupNames) {
        const group = await tx.group.create({
          data: { name, categoryId },
        });
        createdGroups.push(group);
      }

      // 5. Distribute pairs into groups and create standings
      for (let i = 0; i < shuffledPairs.length; i++) {
        const pair = shuffledPairs[i];
        const group = createdGroups[i % numGroups];

        // Connect pair to group
        await tx.group.update({
          where: { id: group.id },
          data: { pairs: { connect: { id: pair.id } } },
        });

        // Create initial standing for the pair in that group
        await tx.groupStanding.create({
          data: {
            groupId: group.id,
            pairId: pair.id,
          },
        });
      }
      
      // 6. Return the newly created groups with their pairs and standings
      return tx.group.findMany({
        where: { categoryId },
        include: {
          pairs: { include: { player1: true, player2: true } },
          standings: { include: { pair: { include: { player1: true, player2: true } } } },
        },
      });
    });

    res.status(201).json(result);

  } catch (error) {
    console.error(`Error generating groups for category ${categoryId}:`, error);
    res.status(500).json({ error: 'Failed to generate groups', details: error.message });
  }
});

// --- Match Management Endpoints ---

// POST to generate all group stage matches for a category
app.post('/categories/:id/generate-matches', async (req, res) => {
  const { id: categoryId } = req.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete all existing matches for this category
      await tx.match.deleteMany({ where: { categoryId, type: 'GROUP_STAGE' } });

      // 2. Get all groups for the category, with their pairs
      const groups = await tx.group.findMany({
        where: { categoryId },
        include: { pairs: true, category: true },
      });

      if (groups.length === 0) {
        throw new Error('No groups found for this category. Please generate groups first.');
      }

      const tournamentId = groups[0].category.tournamentId;
      const createdMatches = [];

      // 3. For each group, generate round-robin matches
      for (const group of groups) {
        const { pairs } = group;
        if (pairs.length < 2) continue; // Not enough pairs to create a match

        for (let i = 0; i < pairs.length; i++) {
          for (let j = i + 1; j < pairs.length; j++) {
            const match = await tx.match.create({
              data: {
                tournamentId,
                pair1Id: pairs[i].id,
                pair2Id: pairs[j].id,
                categoryId,
                groupId: group.id,
              },
            });
            createdMatches.push(match);
          }
        }
      }
      return createdMatches;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error(`Error generating matches for category ${categoryId}:`, error);
    res.status(500).json({ error: 'Failed to generate matches', details: error.message });
  }
});

// POST to generate all group stage matches for a tournament
app.post('/tournaments/:id/generate-matches', async (req, res) => {
  const { id: tournamentId } = req.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete all existing matches for this tournament
      await tx.match.deleteMany({ where: { tournamentId } });

      // 2. Get all groups for the tournament, with their pairs
      const groups = await tx.group.findMany({
        where: { category: { tournamentId } },
        include: { pairs: true, category: true },
      });

      if (groups.length === 0) {
        throw new Error('No groups found for this tournament. Please generate groups first.');
      }

      const createdMatches = [];

      // 3. For each group, generate round-robin matches
      for (const group of groups) {
        const { pairs, categoryId } = group;
        if (pairs.length < 2) continue; // Not enough pairs to create a match

        for (let i = 0; i < pairs.length; i++) {
          for (let j = i + 1; j < pairs.length; j++) {
            const match = await tx.match.create({
              data: {
                tournamentId,
                pair1Id: pairs[i].id,
                pair2Id: pairs[j].id,
                categoryId,
                groupId: group.id,
              },
            });
            createdMatches.push(match);
          }
        }
      }
      return createdMatches;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error(`Error generating matches for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to generate matches', details: error.message });
  }
});

// GET all matches for a tournament, with optional filters
app.get('/tournaments/:id/matches', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { date } = req.query; // e.g., ?date=YYYY-MM-DD

  try {
    let whereClause = { tournamentId };

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 1);

      whereClause.time = {
        gte: startDate,
        lt: endDate,
      };
    }

    const matches = await prisma.match.findMany({
      where: whereClause,
      include: {
        pair1: { include: { player1: true, player2: true } },
        pair2: { include: { player1: true, player2: true } },
        category: true,
        court: true,
        group: true,
      },
      orderBy: {
        time: 'asc',
      },
    });

    res.json(matches);
  } catch (error) {
    console.error(`Error fetching matches for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

// POST to schedule all unscheduled matches for a category
app.post('/categories/:id/schedule-matches', async (req, res) => {
  const { id: categoryId } = req.params;

  try {
    console.log(`[DEBUG] Received request to schedule matches for category: ${categoryId}`);
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    const { tournamentId } = category;
    console.log(`[DEBUG] Found tournament ID: ${tournamentId}`);

    const result = await prisma.$transaction(async (tx) => {
      const tournament = await tx.tournament.findUnique({
        where: { id: tournamentId },
        include: { courts: true },
      });

      if (!tournament || tournament.courts.length === 0) {
        throw new Error('Tournament not found or has no courts.');
      }
            console.log(`[DEBUG] Loaded tournament "${tournament.name}" with ${tournament.courts.length} courts.`);
      const { startDate, endDate, dailyStartTime, dailyEndTime, slotSizeMinutes, courts } = tournament;
      console.log(`[DEBUG] Raw Tournament startDate: ${startDate}, endDate: ${endDate}`);

      const unscheduledMatches = await tx.match.findMany({
        where: { categoryId, time: null },
        include: { category: true, pair1: { include: { player1: true, player2: true } }, pair2: { include: { player1: true, player2: true } } },
      });
      
      if (unscheduledMatches.length === 0) {
        console.log('[DEBUG] No unscheduled matches found for this category.');
        return [];
      }
      console.log(`[DEBUG] Found ${unscheduledMatches.length} unscheduled matches for this category.`);

      const allMatchesToSchedule = unscheduledMatches.sort(() => 0.5 - Math.random()); // Shuffle matches for even distribution

      const courtBlocks = await tx.courtBlock.findMany({ where: { tournamentId } });
      const playerAvailabilities = await tx.playerAvailability.findMany({ where: { tournamentId } });
      console.log(`[DEBUG] Found ${courtBlocks.length} court blocks and ${playerAvailabilities.length} player unavailabilities.`);

      const slots = [];
      const [startHour, startMinute] = dailyStartTime.split(':').map(Number);
      const [endHour, endMinute] = dailyEndTime.split(':').map(Number);

      // Simplify loopStartDate and loopEndDate to directly use the UTC date part
      const loopStartDate = new Date(startDate.toISOString().split('T')[0]); // Get YYYY-MM-DD part and create UTC date
      const loopEndDate = new Date(endDate.toISOString().split('T')[0]);   // Get YYYY-MM-DD part and create UTC date

      console.log(`[DEBUG] After simplified UTC initialization - loopStartDate: ${loopStartDate.toISOString()}, loopEndDate: ${loopEndDate.toISOString()}`);
      console.log(`[DEBUG] Generating slots from ${loopStartDate.toISOString().split('T')[0]} to ${loopEndDate.toISOString().split('T')[0]}`);
      let currentDate = new Date(loopStartDate);
      while (currentDate <= loopEndDate) {
        console.log(`[DEBUG] Current Date in loop: ${currentDate.toISOString().split('T')[0]}`);
        let currentTime = new Date(currentDate);
        currentTime.setUTCHours(startHour, startMinute, 0, 0); // Use setUTCHours for consistency

        let endOfDay = new Date(currentDate);
        endOfDay.setUTCHours(endHour, endMinute, 0, 0); // Use setUTCHours for consistency
        // Si la hora de fin es anterior a la hora de inicio, significa que se extiende al día siguiente en UTC.
        if (endHour < startHour || (endHour === startHour && endMinute < startMinute)) {
          endOfDay.setUTCDate(endOfDay.getUTCDate() + 1); // Use setUTCDate
        }
        
        console.log(`[DEBUG] Generating slots for ${currentDate.toISOString().split('T')[0]} from ${currentTime.toISOString().substring(11, 16)} to ${endOfDay.toISOString().substring(11, 16)}`);

        while (currentTime < endOfDay) {
          for (const court of courts) {
            slots.push({ time: new Date(currentTime), courtId: court.id, isAvailable: true });
          }
          currentTime.setUTCMinutes(currentTime.getUTCMinutes() + slotSizeMinutes); // Use setUTCMinutes
        }
        currentDate.setUTCDate(currentDate.getUTCDate() + 1); // Use setUTCDate
      }
      
      console.log(`[DEBUG] Total slots generated: ${slots.length}`);
      if (slots.length > 0) {
        console.log(`[DEBUG] First slot time: ${slots[0].time.toISOString()}`);
        console.log(`[DEBUG] Last slot time: ${slots[slots.length - 1].time.toISOString()}`);
      }

      const allAvailableSlots = slots; // Declare allAvailableSlots here

      // Mark already scheduled matches as unavailable slots
      const alreadyScheduledMatches = await tx.match.findMany({
          where: {
              tournamentId,
              time: { not: null },
          },
      });
      console.log(`[DEBUG] Found ${alreadyScheduledMatches.length} already scheduled matches.`);

      for (const scheduledMatch of alreadyScheduledMatches) {
          const slotIndex = slots.findIndex(slot => 
              slot.courtId === scheduledMatch.courtId && 
              slot.time.getTime() === new Date(scheduledMatch.time).getTime()
          );
          if (slotIndex > -1) {
              slots[slotIndex].isAvailable = false;
              console.log(`[DEBUG] Slot at ${slots[slotIndex].time.toISOString()} on court ${slots[slotIndex].courtId} marked as UNAVAILABLE (already scheduled).`);
          }
      }

      let scheduledCount = 0;
      const availableSlotsMap = new Map(); // Map to store available slots: 'YYYY-MM-DD' -> Map<courtId, Set<time>>

      // Initialize availableSlotsMap with all possible slots
      let currentMapDate = new Date(loopStartDate);
      while (currentMapDate <= loopEndDate) {
        const dateString = currentMapDate.toISOString().split('T')[0];
        availableSlotsMap.set(dateString, new Map());
        for (const court of courts) {
          availableSlotsMap.get(dateString).set(court.id, new Set());
          let currentTime = new Date(currentMapDate);
          currentTime.setUTCHours(startHour, startMinute, 0, 0);
          let endOfDay = new Date(currentMapDate);
          endOfDay.setUTCHours(endHour, endMinute, 0, 0);
          if (endHour < startHour || (endHour === startHour && endMinute < startMinute)) {
            endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
          }
          while (currentTime < endOfDay) {
            availableSlotsMap.get(dateString).get(court.id).add(currentTime.toISOString());
            currentTime.setUTCMinutes(currentTime.getUTCMinutes() + slotSizeMinutes);
          }
        }
        currentMapDate.setUTCDate(currentMapDate.getUTCDate() + 1);
      }

      // Mark already scheduled matches as unavailable
      for (const scheduledMatch of alreadyScheduledMatches) {
          const dateString = new Date(scheduledMatch.time).toISOString().split('T')[0];
          const timeString = new Date(scheduledMatch.time).toISOString();
          if (availableSlotsMap.has(dateString) && availableSlotsMap.get(dateString).has(scheduledMatch.courtId)) {
              availableSlotsMap.get(dateString).get(scheduledMatch.courtId).delete(timeString);
          }
      }

      // Attempt to schedule matches with better distribution
      let currentDayIndex = 0;
      let currentCourtIndex = 0;
      let currentTimeSlotIndex = 0;

      const sortedDates = Array.from(availableSlotsMap.keys()).sort();

      for (const match of allMatchesToSchedule) {
        if (match.time) continue; // Already scheduled, skip

        let assigned = false;
        // Iterate through days, then courts, then time slots
        for (let d = 0; d < sortedDates.length; d++) {
          const dateToSchedule = sortedDates[(currentDayIndex + d) % sortedDates.length];
          const courtsForDate = courts.sort(() => 0.5 - Math.random()); // Shuffle courts for this day

          for (let c = 0; c < courtsForDate.length; c++) {
            const courtToSchedule = courtsForDate[(currentCourtIndex + c) % courtsForDate.length];
            const availableTimes = Array.from(availableSlotsMap.get(dateToSchedule)?.get(courtToSchedule.id) || []).sort();

            for (let t = 0; t < availableTimes.length; t++) {
              const timeToSchedule = availableTimes[(currentTimeSlotIndex + t) % availableTimes.length];
              const slotTime = new Date(timeToSchedule);

              const slotStartTimeStr = slotTime.toISOString().substring(11, 16);
              const slotEndTime = new Date(slotTime.getTime() + tournament.slotSizeMinutes * 60000);
              const slotEndTimeStr = slotEndTime.toISOString().substring(11, 16);
              const currentTimeSlotStr = `${slotStartTimeStr}-${slotEndTimeStr}`;
              const currentDateStr = slotTime.toISOString().split('T')[0];

              const isCourtBlocked = courtBlocks.some(cb => 
                cb.court.id === courtToSchedule.id && 
                new Date(cb.date).toISOString().split('T')[0] === currentDateStr && 
                cb.timeSlot === currentTimeSlotStr
              );
              if (isCourtBlocked) {
                console.log(`[DEBUG] Slot at ${slotTime.toISOString()} on court ${courtToSchedule.id} is BLOCKED.`);
                continue;
              }

              if (match.pair1 && match.pair2) {
                const matchPlayers = [match.pair1.player1.id, match.pair1.player2.id, match.pair2.player1.id, match.pair2.player2.id];
                const isPlayerUnavailable = playerAvailabilities.some(pa => 
                  matchPlayers.includes(pa.playerId) && 
                  new Date(pa.date).toISOString().split('T')[0] === currentDateStr && 
                  pa.timeSlot === currentTimeSlotStr
                );
                if (isPlayerUnavailable) {
                  console.log(`[DEBUG] Player unavailable for slot at ${slotTime.toISOString()}`);
                  continue;
                }
              }

              match.time = slotTime;
              match.courtId = courtToSchedule.id;
              scheduledCount++;
              console.log(`[DEBUG] Scheduled match ${match.id} at ${slotTime.toISOString()} on court ${courtToSchedule.id}`);
              assigned = true;
              availableSlotsMap.get(dateToSchedule).get(courtToSchedule.id).delete(timeToSchedule); // Mark as used
              
              // Update indices for next match to ensure rotation
              currentDayIndex = (currentDayIndex + d) % sortedDates.length;
              currentCourtIndex = (currentCourtIndex + c) % courtsForDate.length;
              currentTimeSlotIndex = (currentTimeSlotIndex + t + 1) % availableTimes.length;
              break; 
            }
            if (assigned) break;
          }
          if (assigned) break;
        }
        if (!assigned) {
          console.log(`[DEBUG] Could not find a slot for match ${match.id}`);
        }
      }

      console.log(`[DEBUG] Successfully scheduled ${scheduledCount} matches for this category.`);
      for (const match of unscheduledMatches) {
        if (match.time) {
          await tx.match.update({ where: { id: match.id }, data: { time: match.time, courtId: match.courtId } });
        }
      }

      return tx.match.findMany({ where: { categoryId } });
    });

    res.status(200).json(result);

  } catch (error) {
    console.error(`[ERROR] Error scheduling matches for category ${categoryId}:`, error);
    res.status(500).json({ error: 'Failed to schedule matches', details: error.message });
  }
});

// POST to schedule all unscheduled matches for a tournament
app.post('/tournaments/:id/schedule-matches', async (req, res) => {
  const { id: tournamentId } = req.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch tournament details
      const tournament = await tx.tournament.findUnique({
        where: { id: tournamentId },
        include: { courts: true },
      });

      if (!tournament || tournament.courts.length === 0) {
        throw new Error('Tournament not found or has no courts.');
      }

      const { dailyStartTime, dailyEndTime, slotSizeMinutes, courts } = tournament;

      console.log(`[DEBUG] Scheduling matches for tournament: ${tournament.name} (ID: ${tournamentId})`);
      console.log(`[DEBUG] Tournament Dates: ${tournament.startDate.toISOString().split('T')[0]} - ${tournament.endDate.toISOString().split('T')[0]}`);
      console.log(`[DEBUG] Daily Time: ${dailyStartTime} - ${dailyEndTime}`);
      console.log(`[DEBUG] Slot Size: ${slotSizeMinutes} minutes`);
      console.log(`[DEBUG] Number of Courts: ${courts.length}`);

      // 2. Fetch all unscheduled matches for the tournament
      const unscheduledMatches = await tx.match.findMany({
        where: { tournamentId, time: null },
        include: { category: true, pair1: { include: { player1: true, player2: true } }, pair2: { include: { player1: true, player2: true } } },
      });

      if (unscheduledMatches.length === 0) {
        console.log('[DEBUG] No unscheduled matches found for this tournament.');
        return []; // Return empty array if no matches to schedule
      }
      console.log(`[DEBUG] Found ${unscheduledMatches.length} unscheduled matches.`);

      const allMatchesToSchedule = unscheduledMatches.sort(() => 0.5 - Math.random()); // Shuffle matches for even distribution

      // Fetch all court blocks and player availabilities for the tournament
      const courtBlocks = await tx.courtBlock.findMany({ where: { tournamentId } });
      const playerAvailabilities = await tx.playerAvailability.findMany({ where: { tournamentId } });
      console.log(`[DEBUG] Found ${courtBlocks.length} court blocks and ${playerAvailabilities.length} player unavailabilities.`);

      // 3. Generate all available time slots
      const slots = [];
      const [startHour, startMinute] = dailyStartTime.split(':').map(Number);
      const [endHour, endMinute] = dailyEndTime.split(':').map(Number);

      const loopStartDate = new Date(tournament.startDate.toISOString().split('T')[0]); // Get YYYY-MM-DD part and create UTC date
      const loopEndDate = new Date(tournament.endDate.toISOString().split('T')[0]);   // Get YYYY-MM-DD part and create UTC date

      console.log(`[DEBUG] Generating slots from ${loopStartDate.toISOString().split('T')[0]} to ${loopEndDate.toISOString().split('T')[0]}`);
      let currentDate = new Date(loopStartDate);
      while (currentDate <= loopEndDate) {
        let currentTime = new Date(currentDate);
        currentTime.setUTCHours(startHour, startMinute, 0, 0); // Corrected to use setUTCHours

        let endOfDay = new Date(currentDate);
        endOfDay.setUTCHours(endHour, endMinute, 0, 0);
        // If end time is before start time, it means it extends to the next day in UTC.
        if (endHour < startHour || (endHour === startHour && endMinute < startMinute)) {
          endOfDay.setUTCDate(endOfDay.getUTCDate() + 1); // Corrected to use setUTCDate
        }
        
        console.log(`[DEBUG] Generating slots for ${currentDate.toISOString().split('T')[0]} from ${currentTime.toISOString().substring(11, 16)} to ${endOfDay.toISOString().substring(11, 16)}`);

        while (currentTime < endOfDay) {
          for (const court of courts) {
            slots.push({ time: new Date(currentTime), courtId: court.id, isAvailable: true });
          }
          currentTime.setUTCMinutes(currentTime.getUTCMinutes() + slotSizeMinutes);
        }
        currentDate.setUTCDate(currentDate.getUTCDate() + 1);
      }
      
      console.log(`[DEBUG] Total slots generated: ${slots.length}`);
      if (slots.length > 0) {
        console.log(`[DEBUG] First slot time: ${slots[0].time.toISOString()}`);
        console.log(`[DEBUG] Last slot time: ${slots[slots.length - 1].time.toISOString()}`);
      }

      // Mark already scheduled matches as unavailable slots
      const alreadyScheduledMatches = await tx.match.findMany({
          where: {
              tournamentId,
              time: { not: null },
          },
      });
      console.log(`[DEBUG] Found ${alreadyScheduledMatches.length} already scheduled matches.`);

      for (const scheduledMatch of alreadyScheduledMatches) {
          const dateString = new Date(scheduledMatch.time).toISOString().split('T')[0];
          const timeString = new Date(scheduledMatch.time).toISOString();
          // Find the exact slot and mark it as unavailable
          const slotIndex = slots.findIndex(slot => 
              slot.courtId === scheduledMatch.courtId && 
              slot.time.toISOString() === timeString
          );
          if (slotIndex > -1) {
              slots[slotIndex].isAvailable = false;
              console.log(`[DEBUG] Slot at ${slots[slotIndex].time.toISOString()} on court ${slots[slotIndex].courtId} marked as UNAVAILABLE (already scheduled).`);
          }
      }

      let scheduledCount = 0;
      const availableSlotsMap = new Map(); // Map to store available slots: 'YYYY-MM-DD' -> Map<courtId, Set<time>>

      // Initialize availableSlotsMap with all possible slots
      let currentMapDate = new Date(loopStartDate);
      while (currentMapDate <= loopEndDate) {
        const dateString = currentMapDate.toISOString().split('T')[0];
        availableSlotsMap.set(dateString, new Map());
        for (const court of courts) {
          availableSlotsMap.get(dateString).set(court.id, new Set());
          let currentTime = new Date(currentMapDate);
          currentTime.setUTCHours(startHour, startMinute, 0, 0);
          let endOfDay = new Date(currentMapDate);
          endOfDay.setUTCHours(endHour, endMinute, 0, 0);
          if (endHour < startHour || (endHour === startHour && endMinute < startMinute)) {
            endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
          }
          while (currentTime < endOfDay) {
            // Only add truly available slots
            const slotToCheck = slots.find(s => s.courtId === court.id && s.time.toISOString() === currentTime.toISOString());
            if (slotToCheck && slotToCheck.isAvailable) {
              availableSlotsMap.get(dateString).get(court.id).add(currentTime.toISOString());
            }
            currentTime.setUTCMinutes(currentTime.getUTCMinutes() + slotSizeMinutes);
          }
        }
        currentMapDate.setUTCDate(currentMapDate.getUTCDate() + 1);
      }

      // Mark already scheduled matches as unavailable
      for (const scheduledMatch of alreadyScheduledMatches) {
          const dateString = new Date(scheduledMatch.time).toISOString().split('T')[0];
          const timeString = new Date(scheduledMatch.time).toISOString();
          if (availableSlotsMap.has(dateString) && availableSlotsMap.get(dateString).has(scheduledMatch.courtId)) {
              availableSlotsMap.get(dateString).get(scheduledMatch.courtId).delete(timeString);
          }
      }

      // Attempt to schedule matches with better distribution
      let currentDayIndex = 0;
      let currentCourtIndex = 0;
      let currentTimeSlotIndex = 0;

      const sortedDates = Array.from(availableSlotsMap.keys()).sort();

      for (const match of allMatchesToSchedule) {
        if (match.time) continue; // Already scheduled, skip

        let assigned = false;
        // Iterate through days, then courts, then time slots
        for (let d = 0; d < sortedDates.length; d++) {
          const dateToSchedule = sortedDates[(currentDayIndex + d) % sortedDates.length];
          const courtsForDate = courts.sort(() => 0.5 - Math.random()); // Shuffle courts for this day

          for (let c = 0; c < courtsForDate.length; c++) {
            const courtToSchedule = courtsForDate[(currentCourtIndex + c) % courtsForDate.length];
            const availableTimes = Array.from(availableSlotsMap.get(dateToSchedule)?.get(courtToSchedule.id) || []).sort();

            for (let t = 0; t < availableTimes.length; t++) {
              const timeToSchedule = availableTimes[(currentTimeSlotIndex + t) % availableTimes.length];
              const slotTime = new Date(timeToSchedule);

              const slotStartTimeStr = slotTime.toISOString().substring(11, 16);
              const slotEndTime = new Date(slotTime.getTime() + tournament.slotSizeMinutes * 60000);
              const slotEndTimeStr = slotEndTime.toISOString().substring(11, 16);
              const currentTimeSlotStr = `${slotStartTimeStr}-${slotEndTimeStr}`;
              const currentDateStr = slotTime.toISOString().split('T')[0];

              const isCourtBlocked = courtBlocks.some(cb => 
                cb.courtId === courtToSchedule.id && 
                new Date(cb.date).toISOString().split('T')[0] === currentDateStr && 
                cb.timeSlot === currentTimeSlotStr
              );
              if (isCourtBlocked) {
                console.log(`[DEBUG] Slot at ${slotTime.toISOString()} on court ${courtToSchedule.id} is BLOCKED.`);
                continue;
              }

              if (match.pair1 && match.pair2) {
                const matchPlayers = [match.pair1.player1.id, match.pair1.player2.id, match.pair2.player1.id, match.pair2.player2.id];
                const isPlayerUnavailable = playerAvailabilities.some(pa => 
                  matchPlayers.includes(pa.playerId) && 
                  new Date(pa.date).toISOString().split('T')[0] === currentDateStr && 
                  pa.timeSlot === currentTimeSlotStr
                );
                if (isPlayerUnavailable) {
                  console.log(`[DEBUG] Player unavailable for slot at ${slotTime.toISOString()}`);
                  continue;
                }
              }

              match.time = slotTime;
              match.courtId = courtToSchedule.id;
              scheduledCount++;
              console.log(`[DEBUG] Scheduled match ${match.id} at ${slotTime.toISOString()} on court ${courtToSchedule.id}`);
              assigned = true;
              availableSlotsMap.get(dateToSchedule).get(courtToSchedule.id).delete(timeToSchedule); // Mark as used
              
              // Update indices for next match to ensure rotation
              currentDayIndex = (currentDayIndex + d) % sortedDates.length;
              currentCourtIndex = (currentCourtIndex + c) % courtsForDate.length;
              currentTimeSlotIndex = (currentTimeSlotIndex + t + 1) % availableTimes.length;
              break; 
            }
            if (assigned) break;
          }
          if (assigned) break;
        }
        if (!assigned) {
          console.log(`[DEBUG] Could not find a slot for match ${match.id}`);
        }
      }

      console.log(`[DEBUG] Successfully scheduled ${scheduledCount} matches for this tournament.`);

      for (const match of unscheduledMatches) {
        if (match.time) {
          await tx.match.update({ where: { id: match.id }, data: { time: match.time, courtId: match.courtId } });
        }
      }

      return tx.match.findMany({ where: { tournamentId } });
    });

    res.status(200).json(result);

  } catch (error) {
    console.error(`[ERROR] Error scheduling matches for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to schedule matches', details: error.message });
  }
});

// --- Bracket Management Endpoints ---

// GET all bracket matches for a tournament
app.get('/tournaments/:id/bracket', async (req, res) => {
  const { id: tournamentId } = req.params;
  try {
    const bracketMatches = await prisma.match.findMany({
      where: {
        tournamentId,
        type: 'ELIMINATION',
      },
      include: {
        pair1: { include: { player1: true, player2: true } },
        pair2: { include: { player1: true, player2: true } },
        category: true,
      },
      orderBy: [
        { round: 'asc' },
        { order: 'asc' },
      ],
    });
    res.json(bracketMatches);
  } catch (error) {
    console.error(`Error fetching bracket for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch bracket' });
  }
});

// POST to generate an elimination bracket from group stage results
app.post('/tournaments/:id/generate-bracket', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { categoryId, numAdvancing = 2 } = req.body;

  if (!categoryId) {
    return res.status(400).json({ error: 'categoryId is required' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete existing elimination matches for the category
      await tx.match.deleteMany({ where: { categoryId, type: 'ELIMINATION' } });

      // 2. Get groups and their standings, sorted by points
      const groups = await tx.group.findMany({
        where: { categoryId },
        include: {
          standings: { 
            orderBy: { points: 'desc' },
            include: { pair: true }
          },
        },
      });

      // 3. Get the top `numAdvancing` pairs from each group
      const advancingPairs = groups.flatMap(group => 
        group.standings.slice(0, numAdvancing).map((s, i) => ({
          ...s.pair,
          placeholder: `${i + 1}º ${group.name}` // e.g., 1st Group A
        }))
      );

      const totalPairs = advancingPairs.length;
      if (totalPairs < 2) {
        throw new Error('Not enough advancing pairs to create a bracket.');
      }
      
      // For simplicity, this example only handles 8-team brackets
      if (totalPairs !== 8) {
          throw new Error(`This generator only supports 8 advancing pairs for now. Found ${totalPairs}.`);
      }

      // 4. Create ELIMINATION matches
      const createdMatches = [];
      const quarterFinals = [];
      
      // Define pairings (e.g., 1st G-A vs 2nd G-B)
      // This is a simplified, fixed seeding. A real app might need complex seeding logic.
      const seeds = [
        { p1_group: 'Grupo A', p1_rank: 1, p2_group: 'Grupo B', p2_rank: 2 },
        { p1_group: 'Grupo C', p1_rank: 1, p2_group: 'Grupo D', p2_rank: 2 },
        { p1_group: 'Grupo B', p1_rank: 1, p2_group: 'Grupo A', p2_rank: 2 },
        { p1_group: 'Grupo D', p1_rank: 1, p2_group: 'Grupo C', p2_rank: 2 },
      ];

      // Create Quarter-Finals
      for (let i = 0; i < 4; i++) {
        const match = await tx.match.create({
          data: {
            tournamentId,
            categoryId,
            type: 'ELIMINATION',
            round: 1, // Quarter-finals
            order: i + 1,
            placeholder1: `${seeds[i].p1_rank}º ${seeds[i].p1_group}`,
            placeholder2: `${seeds[i].p2_rank}º ${seeds[i].p2_group}`,
          },
        });
        quarterFinals.push(match);
        createdMatches.push(match);
      }

      // Create Semi-Finals
      const semiFinals = [];
      for (let i = 0; i < 2; i++) {
        const match = await tx.match.create({
          data: {
            tournamentId,
            categoryId,
            type: 'ELIMINATION',
            round: 2, // Semi-finals
            order: i + 1,
            placeholder1: `Winner QF${i*2 + 1}`,
            placeholder2: `Winner QF${i*2 + 2}`,
          },
        });
        semiFinals.push(match);
        createdMatches.push(match);
      }

      // Create Final
      const finalMatch = await tx.match.create({
        data: {
          tournamentId,
          categoryId,
          type: 'ELIMINATION',
          round: 3, // Final
          order: 1,
          placeholder1: 'Winner SF1',
          placeholder2: 'Winner SF2',
        },
      });
      createdMatches.push(finalMatch);

      return createdMatches;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error(`Error generating bracket for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to generate bracket', details: error.message });
  }
});


// --- Court Block Endpoints ---

// GET all court blocks for a tournament
app.get('/tournaments/:id/court-blocks', async (req, res) => {
  const { id: tournamentId } = req.params;
  try {
    const blocks = await prisma.courtBlock.findMany({
      where: { tournamentId },
      include: { court: true },
    });
    res.json(blocks);
  } catch (error) {
    console.error(`Error fetching court blocks for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch court blocks' });
  }
});

// POST a new court block
app.post('/tournaments/:id/court-blocks', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { courtId, date, timeSlot, reason } = req.body;

  if (!courtId || !date || !timeSlot) {
    return res.status(400).json({ error: 'courtId, date, and timeSlot are required' });
  }

  try {
    const newBlock = await prisma.courtBlock.create({
      data: {
        tournamentId,
        courtId,
        date: new Date(date),
        timeSlot,
        reason,
      },
      include: { court: true },
    });
    res.status(201).json(newBlock);
  } catch (error) {
    console.error('Error creating court block:', error);
    res.status(500).json({ error: 'Failed to create court block' });
  }
});

// DELETE a court block
app.delete('/court-blocks/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.courtBlock.delete({
      where: { id },
    });
    res.status(204).send(); // No content
  } catch (error) {
    console.error(`Error deleting court block ${id}:`, error);
    res.status(500).json({ error: 'Failed to delete court block' });
  }
});

// --- Player Availability Endpoints ---

// GET all player availabilities for a tournament
app.get('/tournaments/:id/player-availabilities', async (req, res) => {
  const { id: tournamentId } = req.params;
  try {
    const availabilities = await prisma.playerAvailability.findMany({
      where: { tournamentId },
      include: { player: true },
    });
    res.json(availabilities);
  } catch (error) {
    console.error(`Error fetching player availabilities for tournament ${tournamentId}:`, error);
    res.status(500).json({ error: 'Failed to fetch player availabilities' });
  }
});

// POST a new player availability
app.post('/tournaments/:id/player-availabilities', async (req, res) => {
  const { id: tournamentId } = req.params;
  const { playerId, date, timeSlot } = req.body;

  if (!playerId || !date || !timeSlot) {
    return res.status(400).json({ error: 'playerId, date, and timeSlot are required' });
  }

  try {
    const newAvailability = await prisma.playerAvailability.create({
      data: {
        tournamentId,
        playerId,
        date: new Date(date),
        timeSlot,
      },
      include: { player: true },
    });
    res.status(201).json(newAvailability);
  } catch (error) {
    console.error('Error creating player availability:', error);
    res.status(500).json({ error: 'Failed to create player availability' });
  }
});

// DELETE a player availability
app.delete('/player-availabilities/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.playerAvailability.delete({
      where: { id },
    });
    res.status(204).send(); // No content
  } catch (error) {
    console.error(`Error deleting player availability ${id}:`, error);
    res.status(500).json({ error: 'Failed to delete player availability' });
  }
});

app.listen(port, () => {
  console.log(`Backend listening at http://localhost:${port}`);
});
