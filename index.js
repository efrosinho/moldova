import fs from 'fs';

const SQUAD = [
  { name: "Virgiliu Postolachi", sofaScoreId: 901913 },
  { name: "Petru Popescu", sofaScoreId: 1128400 },
  { name: "Alexandru Boiciuc", sofaScoreId: 993881 },
  { name: "Nicolae Rotaru", sofaScoreId: 1517312 },
  { name: "Sergiu Perciun", sofaScoreId: 1592970 },
  { name: "Vadim Rață", sofaScoreId: 98082 },
  { name: "Ștefan Bodișteanu", sofaScoreId: 999025 },
  { name: "Victor Stina", sofaScoreId: 933031 },
  { name: "Dănilă Forov", sofaScoreId: 1142381 },
  { name: "Victor Bogaciuc", sofaScoreId: 932722 },
  { name: "Ștefan Bâtca", sofaScoreId: 1511111 },
  { name: "Teodor Lungu", sofaScoreId: 1110526 },
  { name: "Dan Pușcaș", sofaScoreId: 1050779 },
  { name: "Nicky Cleșcenco", sofaScoreId: 1064125 },
  { name: "Ovidiu David", sofaScoreId: 1154677 },
  { name: "Ion Cărăruș", sofaScoreId: 886921 },
  { name: "Victor Ciumașu", sofaScoreId: 1101870 },
  { name: "Serghei Țurcan", sofaScoreId: 1598190 },
  { name: "Vladimir Fratea", sofaScoreId: 1174380 },
  { name: "Leonard Saca", sofaScoreId: 1567298 },
  { name: "Daniel Dumbrăvanu", sofaScoreId: 939306 },
  { name: "Vladislav Baboglo", sofaScoreId: 926993 },
  { name: "Stephan Negru", sofaScoreId: 1413159 },
  { name: "Mihail Gherasimencov", sofaScoreId: 1513810 },
  { name: "Ioan-Călin Revenco", sofaScoreId: 913145 },
  { name: "Ștefan Mihail", sofaScoreId: 1123592 },
  { name: "Sergiu Plătică", sofaScoreId: 883484 },
  { name: "Ion Borș", sofaScoreId: 1083666 },
  { name: "Daniel Tonică", sofaScoreId: 1845499 },
  { name: "Cătălin Cucoș", sofaScoreId: 1397927 },
  { name: "Cristian Avram", sofaScoreId: 797143 },
  { name: "Dumitru Celeadnic", sofaScoreId: 841968 },
  { name: "Andrei Cojuhar", sofaScoreId: 922192 },
  { name: "Emil Tîmbur", sofaScoreId: 588728 },
  { name: "Mihail Caimacov", sofaScoreId: 884871 },
  { name: "Vitalie Damașcan", sofaScoreId: 856749 },
  { name: "Vlad Răileanu", sofaScoreId: 1124044 },
  { name: "Artur Crăciun", sofaScoreId: 872821 },
  { name: "Nichita Moțpan", sofaScoreId: 1123596 },
  { name: "Iurie Iovu", sofaScoreId: 1009830 },
  { name: "Ilie Botnari", sofaScoreId: 1124026 },
  { name: "Mihai Lupan", sofaScoreId: 1388127 }
];

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': '*/*',
  'Accept-Language': 'en-US,en;q=0.9'
};

const THREE_MONTHS_AGO = Math.floor((Date.now() - (90 * 24 * 60 * 60 * 1000)) / 1000);

async function getAdvancedPlayerData(player) {
  try {
    const eventsRes = await fetch(`https://api.sofascore.com/api/v1/player/${player.sofaScoreId}/events/last/0`, { headers: HEADERS });
    if (!eventsRes.ok) throw new Error(`SofaScore HTTP Error: ${eventsRes.status}`);
    
    const eventsData = await eventsRes.json();

    if (!eventsData.events || eventsData.events.length === 0) {
      return { nume: player.name, meciuri: [] };
    }

    const recentMatches = eventsData.events
      .filter(e => e.startTimestamp >= THREE_MONTHS_AGO)
      .sort((a, b) => b.startTimestamp - a.startTimestamp);

    const detailedMatches = [];
    let totalMinutes = 0;
    let totalGoals = 0;
    let totalAssists = 0;
    let totalRatingSum = 0;
    let ratedCount = 0;

    for (const match of recentMatches) {
      let matchMinutes = 0;
      let matchRating = "N/A";
      let matchGoals = 0;
      let matchAssists = 0;

      try {
        const statsRes = await fetch(`https://api.sofascore.com/api/v1/player/${player.sofaScoreId}/event/${match.id}/statistics`, { headers: HEADERS });
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          const s = statsData.statistics || {};
          
          if (s.minutesPlayed) matchMinutes = s.minutesPlayed;
          if (s.rating) matchRating = parseFloat(s.rating).toFixed(1);
          if (s.goals) matchGoals = s.goals;
          if (s.assists) matchAssists = s.assists;
        }

        if (matchMinutes === 0) {
          const lineUpRes = await fetch(`https://api.sofascore.com/api/v1/event/${match.id}/lineups`, { headers: HEADERS });
          if (lineUpRes.ok) {
            const lineUpData = await lineUpRes.json();
            const allPlayers = [...(lineUpData.home?.players || []), ...(lineUpData.away?.players || [])];
            const pMatch = allPlayers.find(p => p.player?.id === player.sofaScoreId);
            
            if (pMatch && pMatch.statistics) {
              matchMinutes = pMatch.statistics.minutesPlayed || (pMatch.substitute ? 0 : 90);
              if (matchRating === "N/A" && pMatch.statistics.rating) {
                matchRating = parseFloat(pMatch.statistics.rating).toFixed(1);
              }
            }
          }
        }
      } catch (e) {
        // Fallback silențios
      }

      totalMinutes += matchMinutes;
      totalGoals += matchGoals;
      totalAssists += matchAssists;

      if (matchRating !== "N/A") {
        totalRatingSum += parseFloat(matchRating);
        ratedCount++;
      }

      const matchDate = new Date(match.startTimestamp * 1000).toLocaleDateString('ro-RO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

      detailedMatches.push({
        meciId: match.id,
        data: matchDate,
        competitie: match.tournament?.name || "N/A",
        echipaGazda: match.homeTeam?.name || "N/A",
        echipaOaspete: match.awayTeam?.name || "N/A",
        scor: `${match.homeScore?.current ?? 0} - ${match.awayScore?.current ?? 0}`,
        minuteJucate: matchMinutes,
        nota: matchRating,
        goluri: matchGoals,
        paseGol: matchAssists
      });
    }

    const avgRating = ratedCount > 0 ? (totalRatingSum / ratedCount).toFixed(2) : "N/A";

    return {
      nume: player.name,
      sofaScoreId: player.sofaScoreId,
      rezumat3Luni: {
        totalMeciuri: detailedMatches.length,
        totalMinute: totalMinutes,
        medieNota: avgRating,
        totalGoluri: totalGoals,
        totalPaseGol: totalAssists
      },
      istoricMeciuri: detailedMatches
    };

  } catch (err) {
    console.error(`❌ Eroare la ${player.name}:`, err.message);
    return null;
  }
}

async function main() {
  console.log("🔄 Se descarcă datele scouting pentru cei 42 de jucători moldoveni...\n");
  const fullData = [];

  for (const player of SQUAD) {
    const data = await getAdvancedPlayerData(player);
    if (data) {
      fullData.push(data);
      console.log(`✅ ${data.nume}: ${data.rezumat3Luni.totalMinute} min (${data.rezumat3Luni.totalMeciuri} meciuri)`);
    }
    // Pauză de 300ms pentru a evita orice posibilitate de rate limit la apeluri în masă
    await new Promise(r => setTimeout(r, 300));
  }

  fs.writeFileSync('moldova_full_scouting_data.json', JSON.stringify(fullData, null, 2));
  console.log("\n🎉 Gata! Fișierul 'moldova_full_scouting_data.json' a fost creat cu succes.");
}

main();