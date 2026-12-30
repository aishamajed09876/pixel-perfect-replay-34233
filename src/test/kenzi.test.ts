import {describe,it,expect} from 'vitest';
import {activityReward,savingsProgress,level} from '@/lib/kenzi';
describe('KENZI learning rules',()=>{
 it('rewards a correct answer with 50 points only once',()=>{expect(activityReward('school',0,[])).toEqual({correct:true,reward:50});expect(activityReward('school',0,['school'])).toEqual({correct:true,reward:0});});
 it('gives no reward for incorrect decisions',()=>{expect(activityReward('market',0,[])).toEqual({correct:false,reward:0});});
 it.each([['school',0],['market',1],['bank',2],['giving',1],['planning',1]])('accepts the correct financial choice for %s',(id,answer)=>{expect(activityReward(id,answer,[]).correct).toBe(true);});
 it('a bike of 100 with 60 saved is 60 percent complete',()=>{expect(savingsProgress(60,100)).toBe(60);});
 it('never displays savings progress above 100 percent',()=>{expect(savingsProgress(120,100)).toBe(100);expect(savingsProgress(0,0)).toBe(0);});
 it('unlocks a new learning level every 100 points',()=>{expect(level(0)).toBe(1);expect(level(100)).toBe(2);});
});
