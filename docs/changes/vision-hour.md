# One hour in occupied Tbilisi

Design review of the district war at 3025f95. These are proposed play checks, based on source inspection. No timed playthrough yet.

The first hour should leave the player able to tell a story about why they chose a street. Fourteen pickets give the army a footprint. Fourteen identical fights for flags would exhaust it. Keep the owner's liberation rule and story order. The player can start the next available chapter with every local post standing.

## 1. Let me choose the odds

Reach the first available chapter at Freedom Square. With everything standing, the existing hold prompt should warn that the garrison has sent extra men. Give one useful alternative, such as taking a known picket first. Keep the same hold and let me walk away. No confirmation screen.

Compare two saves. Rush the chapter from one. From the other, take a picket and approach again. The predicted strength should now be lower. It is an estimate since some posts cannot fit a partner. After entry, weaken the street further where possible and reload. The street can change, the chapter force must stay fixed. Check both winter travel and an in-city chapter. At review, district-map.js uses 1 + left even after chapters.js locks the force. The delayed warning misses the decision.

## 2. Make a bad alarm useful

In Sololaki on Rebel, scout Betlemi and Lermontov. Approach Betlemi after 22:00. Slip in through the side, cut the line and wake the camp. Repeat from the same save with the wire live. Let the call finish and break sight. Now Lermontov has lent men. Which street is worth attacking next?

- A cut line keeps both crews in place. A disabled mast prevents neighbouring pickets answering. Local gunfire can still draw nearby soldiers.
- A completed call names the donor and the actual number moving. Follow the same soldier IDs through departure, arrival, surrender and reload. Do not count a transfer twice. If only a lookout remains, skip that donor or report no reply. At review, help() filters the lookout after choosing a post and can announce two men for zero.
- Return after taking one flag. The road nearby has fewer threats and the chest works. The other pocket can still be hostile. Reward and flag survive reload once.

## 3. Remember why the neighbour talked

The Sololaki informant says the army holds his brother in the detention yard. Take that base before meeting him. Have him ask about his brother in the records. The base receipt proves that Tako seized the records. It does not establish a rescue. Keep the original price unless a picket has fallen.

Test once with the original fee and again with a fallen picket and no cash, a holstered weapon and no soldier watching. Both should uncover a practical next move. Repeat after reload. No second payment or reward. Taking the base, both pickets and Two Cups must still free the district with no informant, dump or tower completion.

## Stop adding work when the street tells the story

Play one direct route and one detour on the same difficulty. Record the first voluntary detour, what made it appealing and one consequence spotted without opening the map. If both players feel compelled to clear every icon before entering, fix the warning and the street feedback first. Avoid another progress bar, compulsory tutorial, recurring defence timer or automatic recapture.
