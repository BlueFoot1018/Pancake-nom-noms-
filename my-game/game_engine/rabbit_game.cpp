#include <iostream>
#include <string>
#include <cstdlib>

enum Phase { IDLE=0, FEEDING=1, EXPLODING=2, REVEALED=3 };
struct GameState { int level; Phase phase; };

Phase parsePhase(const std::string& s) {
    if (s == "feeding")   return FEEDING;
    if (s == "exploding") return EXPLODING;
    if (s == "revealed")  return REVEALED;
    return IDLE;
}
std::string phaseStr(Phase p) {
    switch (p) {
        case FEEDING:   return "feeding";
        case EXPLODING: return "exploding";
        case REVEALED:  return "revealed";
        default:        return "idle";
    }
}

GameState transition(const std::string& action, GameState cur) {
    GameState next = cur;
    if (action == "feed") {
        if (cur.phase != IDLE) return cur;
        next.phase = (cur.level >= 3) ? EXPLODING : FEEDING;
    } else if (action == "complete_feed") {
        if (cur.phase != FEEDING) return cur;
        next.level = cur.level + 1;
        next.phase = IDLE;
    } else if (action == "complete_explode") {
        if (cur.phase != EXPLODING) return cur;
        next.phase = REVEALED;
    } else if (action == "reset") {
        next.level = 0;
        next.phase = IDLE;
    }
    return next;
}

int main(int argc, char* argv[]) {
    if (argc < 4) {
        std::cout << "{\"error\": \"Usage: rabbit_game <action> <level> <phase>\"}" << std::endl;
        return 1;
    }
    int level = std::atoi(argv[2]);
    if (level < 0) level = 0;
    if (level > 3) level = 3;
    GameState cur  = { level, parsePhase(argv[3]) };
    GameState next = transition(argv[1], cur);
    bool feed = (next.phase == IDLE);
    std::cout << "{\"level\": " << next.level << ", \"phase\": \"" << phaseStr(next.phase) << "\", \"canFeed\": " << (feed ? "true" : "false") << "}" << std::endl;
    return 0;
}