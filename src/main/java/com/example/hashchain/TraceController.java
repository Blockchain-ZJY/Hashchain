package com.example.hashchain;

import com.example.hashchain.model.Block;
import com.example.hashchain.model.Event;
import com.example.hashchain.service.BlockService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class TraceController {

    @Autowired
    private BlockService blockService;

    @PostMapping("/events")
    public java.util.Map<String, String> uploadEvent(@RequestBody Object payload) {
        String eventId = UUID.randomUUID().toString();
        Event event = new Event(eventId, payload, System.currentTimeMillis());
        blockService.addEvent(event);

        java.util.Map<String, String> response = new java.util.HashMap<>();
        response.put("txHash", eventId);
        response.put("message", "Event broadcasted successfully");
        return response;
    }

    @GetMapping("/status")
    public java.util.Map<String, Object> getStatus() {
        return blockService.getChainStats();
    }

    @GetMapping("/stats")
    public java.util.Map<String, Object> getStats() {
        return blockService.getChainStats();
    }

    @GetMapping("/blocks/{hash}")
    public Block getBlock(@PathVariable String hash) {
        return blockService.getBlockByHash(hash).orElse(null);
    }

    @GetMapping("/blocks/index/{index}")
    public Block getBlockByIndex(@PathVariable int index) {
        return blockService.getBlockByIndex(index).orElse(null);
    }

    @GetMapping("/blocks/recent")
    public List<Block> getRecentBlocks(@RequestParam(defaultValue = "10") int limit) {
        return blockService.getRecentBlocks(limit);
    }

    @GetMapping("/blocks/search")
    public List<Block> searchBlocks(@RequestParam String q) {
        return blockService.searchByEventData(q);
    }

    @GetMapping("/trace/event/{eventId}")
    public List<Block> traceEvent(@PathVariable String eventId) {
        return blockService.searchByEventData(eventId);
    }

    @GetMapping("/blocks/{hash}/proof/{eventId}")
    public List<String> getMerkleProof(@PathVariable String hash, @PathVariable String eventId) {
        return blockService.getMerkleProof(hash, eventId);
    }

    @GetMapping("/validate")
    public String validate() {
        return blockService.validateChain();
    }
}
