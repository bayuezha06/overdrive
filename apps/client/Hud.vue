<script setup lang="ts">
import { pursuitTier } from "../../packages/game-data/pursuit";
import { computed } from "vue";
import { cars, type Settings } from "../../packages/game-data";
import { district, places, dist } from "../../packages/map-data";
import { type State, type Profile } from "../../packages/protocol";
const props = defineProps<{
  s: State;
  user: Profile;
  speed: number;
  goal: number;
  hint: string;
  notice: string;
  gear: string;
  rev: number;
  angle: number;
}>();
const hour = computed(
  () =>
    String(Math.floor(props.s.hour)).padStart(2, "0") +
    ":" +
    String(Math.floor(props.s.hour * 60) % 60).padStart(2, "0"),
);
const dest = computed(() => places[props.goal]);
const arrow = computed(
  () =>
    Math.atan2(dest.value.y - props.s.me.y, dest.value.x - props.s.me.x) +
    props.angle,
);
</script>
<template>
  <section class="hud">
    <div class="tl">
      <div class="badge tag">
        <i class="helmet"></i><b>{{ user.name }}</b
        ><small>{{ cars[user.car].name }}</small>
      </div>
      <div class="purse">
        <b>CR</b> {{ user.cash.toLocaleString() }}　<span>REP</span>
        {{ user.rep }}
      </div>
    </div>
    <div class="tr">
      <div class="badge clock">
        <i :class="s.rain ? 'rain' : 'sun'"></i>{{ hour }}<em></em
        ><i class="bars"></i>{{ s.online }} 在线
      </div>
      <div
        class="law"
        v-if="s.law"
        :class="{ caution: s.law === '警告', searching: s.search }"
      >
        <i class="beacon"></i>
        {{ s.law }}
        <span v-if="s.heat" class="heat" :aria-label="s.heat + '星'"
          ><i v-for="n in 5" :key="n" :class="{ hot: n <= s.heat }"></i
        ></span>
        {{ s.search ? Math.ceil(s.search / 60) + " s" : "" }}
        <div v-if="s.search" class="meter">
          <div
            :style="{
              width: s.search / (0.6 * pursuitTier(s.heat).seconds) + '%',
            }"
          ></div>
        </div>
        <div v-if="s.give">
          认罚　{{ Math.min(100, Math.round(s.give / 1.2)) }}%
        </div>
        <div v-if="s.control">
          {{ s.boxed ? "两侧包夹" : "控制" }}　{{ Math.round(s.control) }}%
        </div>
        <div v-if="s.control" class="meter">
          <div :style="{ width: s.control + '%' }"></div>
        </div>
      </div>
    </div>
    <div class="center">
      <div v-if="dest && user.settings.nav" class="badge destination">
        <i class="arrow" :style="{ transform: 'rotate(' + arrow + 'rad)' }"></i
        >{{ dest.name }}　<b>{{ Math.round(dist(s.me, dest)) }} m</b>
      </div>
      <div class="race" v-if="s.race">
        <span v-if="s.race.bonus">FM 98.6　</span>{{ s.race.phase }}　{{
          s.race.place
        }}
        / {{ s.race.count }}　{{ (Math.abs(s.race.t) / 60).toFixed(2) }}
        s
      </div>
      <div class="msg" v-if="notice">{{ notice }}</div>
      <div class="countdown" v-if="s.race && s.race.phase === '发车'">
        {{ Math.ceil(-s.race.t / 60) }}
      </div>
    </div>
    <div class="bl">
      <div class="loc">
        <i></i>{{ district(s.me)
        }}<small> {{ user.settings.keys.map.replace(/^Key/, "") }} </small>
      </div>
      <canvas class="map" id="mini" width="166" height="102"></canvas>
    </div>
    <div class="speed br">
      <div
        class="drifting"
        v-if="s.me.drift > 0.12 && s.me.slip > 3 && speed > 22"
      >
        DRIFT　{{
          Math.round(
            Math.atan2(
              s.me.slip,
              Math.abs(Math.cos(s.me.a) * s.me.vx + Math.sin(s.me.a) * s.me.vy),
            ) * 57.296,
          )
        }}°
      </div>
      <div class="digits">
        <span :style="{ opacity: speed >= 100 ? 0 : 0.3 }">{{
          speed < 10 ? "00" : speed < 100 ? "0" : ""
        }}</span>{{ speed }}<small>KM/H</small><strong>{{ gear }}</strong>
      </div>
      <div class="rev">
        <i
          v-for="j in 23"
          :key="j"
          :class="{ on: rev >= j / 23, hot: j > 18 }"
        ></i>
      </div>
      <div class="nitro">
        <b>BOOST</b>
        <div class="meter">
          <div :style="{ width: s.me.tank * 100 + '%' }"></div>
        </div>
      </div>
    </div>
    <div class="hint" v-if="hint">{{ hint }}</div>
  </section>
</template>
<style scoped>
.drifting {
  position: absolute;
  right: 0;
  bottom: calc(100% + 6px);
  color: #ffdd83;
  background: #19203dec;
  padding: 4px 9px;
  border-right: 4px solid #ff994a;
  font-size: 16px;
  letter-spacing: 1px;
}
.heat {
  display: inline-flex;
  gap: 3px;
  vertical-align: 1px;
  margin-left: 5px;
}
.heat i {
  width: 14px;
  height: 14px;
  background: #505772;
  clip-path: polygon(
    43% 0,
    57% 0,
    57% 15%,
    71% 15%,
    71% 30%,
    100% 30%,
    100% 53%,
    86% 53%,
    86% 67%,
    72% 67%,
    72% 80%,
    86% 80%,
    86% 100%,
    66% 100%,
    66% 86%,
    34% 86%,
    34% 100%,
    14% 100%,
    14% 80%,
    28% 80%,
    28% 67%,
    14% 67%,
    14% 53%,
    0 53%,
    0 30%,
    29% 30%,
    29% 15%,
    43% 15%
  );
}
.heat .hot {
  background: #ffce67;
}
.heat .hot:nth-child(n + 4) {
  background: #ff644f;
}
.law.caution {
  color: #ffcd79;
}
.law.searching {
  color: #7eeadd;
}
.law .meter {
  margin-top: 4px;
  background: #394057;
  height: 5px;
}
.law .meter > div {
  height: 100%;
  background: currentColor;
}
.beacon {
  display: inline-block;
  width: 18px;
  height: 8px;
  margin-right: 6px;
  background: linear-gradient(
    to right,
    #ff5468 44%,
    #182543 44% 56%,
    #5fafff 56%
  );
  border-bottom: 2px solid #a1b3d8;
}
</style>
