---
children_hash: 793edfb85ef0e532cf099c8a1dca704524b22eae8bc78a1361401f922cfb601d
compression_ratio: 0.7073791348600509
condensation_order: 0
covers: [building_factory_architecture.md]
covers_token_total: 393
summary_level: d0
token_count: 278
type: summary
---
### Building Factory Architecture Summary

The Building Factory architecture (src/city/BuildingFactory.ts) manages the procedural generation and visual state of city buildings, including mesh management, fire effects, and PBR material caching.

Key Architectural Components:
- Data Flow: The system transforms raw data through a create/update pipeline (createBuilding/updateBuilding -> applyDataVisuals -> createBuildingMaterial -> tickWarningFires).
- Material Management: Facade rendering utilizes PBR materials cached by the pattern `^bldg_pbr_[a-z]+_[0-9]+$`, based on status and active row count.
- Visual Logic: Active texture rows are mapped from the ground up to prevent visual bunching. Fire effects are synchronized via PointLight updates triggered at 50ms intervals.

Operational Rules and Constraints:
- Height Clamping: Building height must remain between 4 and 90 units.
- Fire Triggers: Effects are activated for buildings satisfying the condition: age > 120 and depth > 0.

Related Documentation:
- For further details on visual effects and fire implementation, refer to building_fire_effect.md.